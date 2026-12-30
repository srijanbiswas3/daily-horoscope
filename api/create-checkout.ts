// Vercel Serverless Function: Hardened Stripe Payment Gateway Checkout Session
// Set STRIPE_SECRET_KEY in Vercel Environment Variables to enable live checkout.

import {
  ApiReqLike,
  ApiResLike,
  applySecurityCors,
  checkRateLimit,
  getClientIp,
  getHeader,
  getSupabaseServiceHeaders,
  isAllowedReturnUrl,
  isBodyTooLarge,
  verifySupabaseBearerUser,
} from './_security';

interface CheckoutRequest {
  productId?: string;
  currency?: string;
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
  {
    title: string;
    inrPaise: number;
    usdCents: number;
    mode: 'subscription' | 'payment';
    interval?: 'month' | 'year';
  }
> = {
  combo_annual: { title: 'Cosmic Annual Bundle (Plus + 50 Tokens)', inrPaise: 119900, usdCents: 5999, mode: 'subscription', interval: 'year' },
  combo_starter: { title: 'Starter Launch Pack (1 Mo Plus + 40 Tokens)', inrPaise: 29900, usdCents: 1499, mode: 'payment' },
  combo_monthly: { title: 'Plus Monthly Pass (Plus + 15 Tokens)', inrPaise: 19900, usdCents: 999, mode: 'subscription', interval: 'month' },
  pack_5: { title: '5 Cosmic Tokens (Launch Offer)', inrPaise: 1000, usdCents: 50, mode: 'payment' },
  pack_10: { title: '10 Cosmic Tokens (Launch Offer)', inrPaise: 2900, usdCents: 149, mode: 'payment' },
  pack_30: { title: '30 Cosmic Tokens (Launch Offer)', inrPaise: 7900, usdCents: 399, mode: 'payment' },
  pack_100: { title: '100 Cosmic Tokens (Launch Offer)', inrPaise: 19900, usdCents: 999, mode: 'payment' },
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

  if (isBodyTooLarge(req.headers, 16 * 1024)) {
    res.status(413).json({ gatewayConfigured: true, error: 'Request payload too large.' });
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

  const userLimit = checkRateLimit(`checkout-user:${auth.userId}`, 5, 60_000);
  if (!userLimit.allowed) {
    res.setHeader('Retry-After', String(userLimit.retryAfterSec));
    res.status(429).json({ gatewayConfigured: true, error: 'Too many checkout attempts. Please wait a minute.' });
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
  const loyaltyPercent =
    verifiedStreak >= 20 && Boolean(body.productId?.startsWith('combo_')) ? 25 : 0;

  // Validate any coupon strictly on the server (no repeated/stacked discounts)
  let appliedCouponCode: string | null = null;
  let couponPercent = 0;
  const requestedCoupon =
    typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : '';

  if (requestedCoupon) {
    const supabaseUrl =
      process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const authHeader = getHeader(req.headers, 'authorization');
    const bearer = authHeader?.replace(/^Bearer\s+/i, '').trim() ?? '';

    if (!supabaseUrl || !serviceRoleKey || !bearer) {
      res.status(401).json({ gatewayConfigured: true, error: 'Please sign in to apply a coupon code.' });
      return;
    }

    const couponRes = await fetch(`${supabaseUrl}/rest/v1/rpc/validate_coupon_code`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearer}`,
        apikey: serviceRoleKey,
      },
      body: JSON.stringify({
        p_code: requestedCoupon,
        p_product_id: body.productId,
      }),
    });

    if (!couponRes.ok) {
      res.status(502).json({ gatewayConfigured: true, error: 'Could not validate coupon code.' });
      return;
    }

    const couponJson = (await couponRes.json()) as {
      ok?: boolean;
      code?: string;
      discountPercent?: number;
      error?: string;
    };

    if (!couponJson.ok || !couponJson.code || typeof couponJson.discountPercent !== 'number') {
      res.status(400).json({
        gatewayConfigured: true,
        error: couponJson.error || 'Invalid or expired coupon code.',
      });
      return;
    }

    // Never stack coupon on top of 20-day streak discount — only the single highest discount applies.
    if (couponJson.discountPercent > loyaltyPercent) {
      appliedCouponCode = couponJson.code;
      couponPercent = Math.min(90, Math.max(1, Math.trunc(couponJson.discountPercent)));
    }
  }

  const requestedCurrency =
    typeof body.currency === 'string' && body.currency.trim().toUpperCase() === 'USD'
      ? 'usd'
      : 'inr';
  const baseMinorAmount = requestedCurrency === 'usd' ? item.usdCents : item.inrPaise;
  const minMinorAmount = requestedCurrency === 'usd' ? 50 : 5000;

  const appliedDiscountPercent = Math.max(loyaltyPercent, couponPercent);
  const usingCoupon = Boolean(appliedCouponCode && couponPercent > loyaltyPercent);
  const finalAmountCents = Math.max(
    minMinorAmount,
    Math.round((baseMinorAmount * (100 - appliedDiscountPercent)) / 100)
  );
  const lineItemLabel = usingCoupon
    ? `${item.title} (${appliedDiscountPercent}% off · ${appliedCouponCode})`
    : loyaltyPercent > 0
    ? `${item.title} (25% 20-Day Streak Loyalty Rate)`
    : item.title;

  const origin = isAllowedReturnUrl(body.returnUrl);
  const form = new URLSearchParams();
  form.set('mode', item.mode);
  form.set('success_url', `${origin}?checkout=success&product=${encodeURIComponent(body.productId!)}`);
  form.set('cancel_url', `${origin}?checkout=canceled`);
  // Disable Stripe promo code input whenever an app discount is already applied so discounts cannot stack.
  form.set('allow_promotion_codes', appliedDiscountPercent > 0 ? 'false' : 'true');
  if (auth.userId) {
    form.set('client_reference_id', auth.userId);
    form.set('metadata[user_id]', auth.userId);
  }
  if (auth.email) {
    form.set('customer_email', auth.email);
  }
  form.set('metadata[product_id]', body.productId!);
  if (usingCoupon && appliedCouponCode) {
    form.set('metadata[coupon_code]', appliedCouponCode);
    form.set('metadata[discount_percent]', String(couponPercent));
  }
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', requestedCurrency);
  form.set('line_items[0][price_data][unit_amount]', String(finalAmountCents));
  form.set('line_items[0][price_data][product_data][name]', lineItemLabel);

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
  } catch {
    res.status(502).json({
      gatewayConfigured: true,
      error: 'Unable to start checkout right now. Please try again.',
    });
  }
}
