// Vercel Serverless Function: Hardened Stripe Payment Gateway Checkout Session
// Set STRIPE_SECRET_KEY in Vercel Environment Variables to enable live checkout.

import {
  ApiReqLike,
  ApiResLike,
  applySecurityCors,
  checkRateLimit,
  getClientIp,
  getSupabaseServiceHeaders,
  isAllowedReturnUrl,
  verifySupabaseBearerUser,
} from './_security';

interface CheckoutRequest {
  productId?: string;
  title?: string;
  amountCents?: number;
  mode?: 'subscription' | 'payment';
  interval?: 'month' | 'year';
  couponCode?: string;
  streakDays?: number;
  returnUrl?: string;
}

const PRODUCT_CATALOG: Record<
  string,
  { title: string; amountCents: number; mode: 'subscription' | 'payment'; interval?: 'month' | 'year' }
> = {
  combo_annual: { title: 'Cosmic Annual Bundle (Plus + 50 Tokens)', amountCents: 5999, mode: 'subscription', interval: 'year' },
  combo_starter: { title: 'Starter Launch Pack (1 Mo Plus + 40 Tokens)', amountCents: 1499, mode: 'payment' },
  combo_monthly: { title: 'Plus Monthly Pass (Plus + 15 Tokens)', amountCents: 999, mode: 'subscription', interval: 'month' },
  pack_10: { title: '10 Cosmic Tokens', amountCents: 199, mode: 'payment' },
  pack_30: { title: '30 Cosmic Tokens', amountCents: 499, mode: 'payment' },
  pack_100: { title: '100 Cosmic Tokens', amountCents: 1299, mode: 'payment' },
};

async function fetchVerifiedStreakDays(userId: string): Promise<number> {
  const supabaseUrl =
    process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) return 0;

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=current_streak`,
      {
        headers: getSupabaseServiceHeaders(serviceRoleKey),
      }
    );
    if (!res.ok) return 0;
    const rows = (await res.json()) as Array<{ current_streak?: number }>;
    return typeof rows[0]?.current_streak === 'number' ? rows[0].current_streak : 0;
  } catch {
    return 0;
  }
}

export default async function handler(req: ApiReqLike, res: ApiResLike) {
  applySecurityCors(req, res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ gatewayConfigured: false, error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`checkout:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    res.status(429).json({ gatewayConfigured: true, error: 'Too many checkout attempts. Please wait a minute.' });
    return;
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    res.status(200).json({ gatewayConfigured: false });
    return;
  }

  const auth = await verifySupabaseBearerUser(req);
  if (!auth.configured) {
    res.status(503).json({ gatewayConfigured: true, error: 'Authentication verification unavailable.' });
    return;
  }
  if (!auth.userId) {
    res.status(401).json({ gatewayConfigured: true, error: 'Please sign in before checkout.' });
    return;
  }

  let body: CheckoutRequest;
  try {
    body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {}) as CheckoutRequest;
  } catch {
    res.status(400).json({ gatewayConfigured: true, error: 'Invalid JSON request body' });
    return;
  }

  const item = body.productId ? PRODUCT_CATALOG[body.productId] : undefined;
  if (!item) {
    res.status(400).json({ gatewayConfigured: true, error: 'Invalid productId' });
    return;
  }

  // Always verify 20-day streak loyalty eligibility from the database on the server
  const verifiedStreak = auth.userId ? await fetchVerifiedStreakDays(auth.userId) : 0;
  const isLoyaltyEligible =
    verifiedStreak >= 20 && Boolean(body.productId?.startsWith('combo_'));
  const finalAmountCents = isLoyaltyEligible
    ? Math.round(item.amountCents * 0.75) // 25% loyalty discount at 20-day streak
    : item.amountCents;

  const origin = isAllowedReturnUrl(body.returnUrl);
  const form = new URLSearchParams();
  form.set('mode', item.mode);
  form.set('success_url', `${origin}?checkout=success&product=${encodeURIComponent(body.productId!)}`);
  form.set('cancel_url', `${origin}?checkout=canceled`);
  form.set('allow_promotion_codes', 'true');
  if (auth.userId) {
    form.set('client_reference_id', auth.userId);
    form.set('metadata[user_id]', auth.userId);
  }
  if (auth.email) {
    form.set('customer_email', auth.email);
  }
  form.set('metadata[product_id]', body.productId!);
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', 'usd');
  form.set('line_items[0][price_data][unit_amount]', String(finalAmountCents));
  form.set(
    'line_items[0][price_data][product_data][name]',
    isLoyaltyEligible ? `${item.title} (25% 20-Day Streak Loyalty Rate)` : item.title
  );

  if (item.mode === 'subscription' && item.interval) {
    form.set('line_items[0][price_data][recurring][interval]', item.interval);
  }

  try {
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const json = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !json.url) {
      throw new Error(json.error?.message || `Stripe error (${stripeRes.status})`);
    }

    res.status(200).json({ gatewayConfigured: true, checkoutUrl: json.url });
  } catch (err) {
    res.status(502).json({
      gatewayConfigured: true,
      error: err instanceof Error ? err.message : 'Unable to start checkout',
    });
  }
}
