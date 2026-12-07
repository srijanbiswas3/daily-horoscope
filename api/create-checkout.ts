// Vercel Serverless Function: Stripe Payment Gateway Checkout Session
// Set STRIPE_SECRET_KEY in Vercel Environment Variables to enable live checkout.

interface ReqLike {
  method?: string;
  body?: unknown;
}

interface ResLike {
  status: (code: number) => ResLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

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

export default async function handler(req: ReqLike, res: ResLike) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ gatewayConfigured: false, error: 'Method not allowed' });
    return;
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    res.status(200).json({ gatewayConfigured: false });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {}) as CheckoutRequest;
  const item = body.productId ? PRODUCT_CATALOG[body.productId] : undefined;
  if (!item) {
    res.status(400).json({ gatewayConfigured: true, error: 'Invalid productId' });
    return;
  }

  const isLoyaltyEligible =
    typeof body.streakDays === 'number' &&
    body.streakDays >= 20 &&
    body.productId?.startsWith('combo_');
  const finalAmountCents = isLoyaltyEligible
    ? Math.round(item.amountCents * 0.75) // 25% loyalty discount at 20-day streak
    : item.amountCents;

  const origin = body.returnUrl?.trim() || 'https://daily-horoscope-sigma.vercel.app';
  const form = new URLSearchParams();
  form.set('mode', item.mode);
  form.set('success_url', `${origin}?checkout=success&product=${encodeURIComponent(body.productId!)}`);
  form.set('cancel_url', `${origin}?checkout=canceled`);
  form.set('allow_promotion_codes', 'true');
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
