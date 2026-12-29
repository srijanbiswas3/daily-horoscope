// Vercel Serverless Function: Verified Stripe Webhook Handler
// Verifies Stripe-Signature (HMAC-SHA256) and grants Plus subscriptions / Cosmic Tokens
// strictly on the server using SUPABASE_SERVICE_ROLE_KEY.

import crypto from 'crypto';
import { ApiReqLike, ApiResLike, getHeader, getSupabaseServiceHeaders } from './_security';

export const config = {
  api: {
    bodyParser: false,
  },
};

const PRODUCT_GRANTS: Record<string, { activatePlus: boolean; bonusTokens: number; days?: number }> = {
  combo_annual: { activatePlus: true, bonusTokens: 50, days: 365 },
  combo_starter: { activatePlus: true, bonusTokens: 40, days: 30 },
  combo_monthly: { activatePlus: true, bonusTokens: 15, days: 30 },
  pack_10: { activatePlus: false, bonusTokens: 10 },
  pack_30: { activatePlus: false, bonusTokens: 30 },
  pack_100: { activatePlus: false, bonusTokens: 100 },
};

const MAX_WEBHOOK_BYTES = 256 * 1024;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function readRawBody(req: ApiReqLike & AsyncIterable<Buffer | string>): Promise<string | null> {
  if (typeof req.body === 'string') {
    return Buffer.byteLength(req.body, 'utf8') > MAX_WEBHOOK_BYTES ? null : req.body;
  }
  if (Buffer.isBuffer(req.body)) {
    return req.body.length > MAX_WEBHOOK_BYTES ? null : req.body.toString('utf8');
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    total += buf.length;
    if (total > MAX_WEBHOOK_BYTES) return null;
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function verifyStripeSignature(rawBody: string, sigHeader: string, secret: string): boolean {
  const parts = sigHeader.split(',').reduce<Record<string, string>>((acc, part) => {
    const [k, v] = part.split('=');
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  // Reject replay attacks older than 5 minutes
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(v1, 'hex'));
  } catch {
    return false;
  }
}

export default async function handler(
  req: ApiReqLike & AsyncIterable<Buffer | string>,
  res: ApiResLike
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const supabaseUrl =
    process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    res.status(503).json({ error: 'Webhook verification not configured' });
    return;
  }

  const sig = getHeader(req.headers, 'stripe-signature');
  if (!sig) {
    res.status(400).json({ error: 'Missing Stripe-Signature header' });
    return;
  }

  const contentLen = Number(getHeader(req.headers, 'content-length') ?? '0');
  if (Number.isFinite(contentLen) && contentLen > MAX_WEBHOOK_BYTES) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }

  const rawBody = await readRawBody(req);
  if (rawBody === null) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }
  if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
    res.status(400).json({ error: 'Invalid Stripe-Signature' });
    return;
  }

  let event: {
    id?: string;
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_status?: string;
        client_reference_id?: string;
        current_period_end?: number;
        metadata?: {
          user_id?: string;
          product_id?: string;
          coupon_code?: string;
          discount_percent?: string;
        };
        subscription_details?: { metadata?: { user_id?: string } };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  // Idempotency guard: claim event.id once in public.stripe_webhook_events so retries cannot double-grant
  if (event.id) {
    const claimRes = await fetch(`${supabaseUrl}/rest/v1/stripe_webhook_events`, {
      method: 'POST',
      headers: getSupabaseServiceHeaders(serviceRoleKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      }),
      body: JSON.stringify({
        event_id: event.id,
        event_type: event.type ?? 'unknown',
      }),
    });
    if (claimRes.status === 409) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }
    if (!claimRes.ok) {
      res.status(503).json({ error: 'Could not record webhook idempotency' });
      return;
    }
  }

  const obj = event.data?.object;

  if (event.type === 'checkout.session.completed') {
    const userId = obj?.metadata?.user_id || obj?.client_reference_id;
    const productId = obj?.metadata?.product_id;
    const grant = productId ? PRODUCT_GRANTS[productId] : undefined;

    if (userId && UUID_REGEX.test(userId) && grant && obj?.payment_status === 'paid') {
      if (grant.activatePlus) {
        const expiresAt = grant.days
          ? new Date(Date.now() + grant.days * 86400000).toISOString()
          : null;

        await fetch(`${supabaseUrl}/rest/v1/subscriptions?on_conflict=user_id`, {
          method: 'POST',
          headers: getSupabaseServiceHeaders(serviceRoleKey, {
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          }),
          body: JSON.stringify({
            user_id: userId,
            entitlement: 'plus',
            status: 'active',
            expires_at: expiresAt,
            updated_at: new Date().toISOString(),
          }),
        });
      }

      if (grant.bonusTokens > 0) {
        await fetch(`${supabaseUrl}/rest/v1/rpc/grant_cosmic_tokens`, {
          method: 'POST',
          headers: getSupabaseServiceHeaders(serviceRoleKey, {
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({
            p_user_id: userId,
            p_amount: grant.bonusTokens,
          }),
        });
      }

      const usedCoupon = obj?.metadata?.coupon_code?.trim().toUpperCase();
      const usedDiscount = Number(obj?.metadata?.discount_percent ?? '0');
      if (usedCoupon && obj?.id) {
        await fetch(`${supabaseUrl}/rest/v1/rpc/record_coupon_redemption`, {
          method: 'POST',
          headers: getSupabaseServiceHeaders(serviceRoleKey, {
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({
            p_code: usedCoupon,
            p_user_id: userId,
            p_product_id: productId,
            p_discount_percent: Number.isFinite(usedDiscount) && usedDiscount > 0 ? usedDiscount : 1,
            p_stripe_session_id: obj.id,
          }),
        });
      }
    }
  } else if (
    event.type === 'customer.subscription.deleted' ||
    event.type === 'invoice.payment_failed' ||
    event.type === 'charge.refunded'
  ) {
    const userId = obj?.metadata?.user_id || obj?.subscription_details?.metadata?.user_id;
    if (userId && UUID_REGEX.test(userId)) {
      const nextStatus = event.type === 'invoice.payment_failed' ? 'expired' : 'canceled';
      await fetch(
        `${supabaseUrl}/rest/v1/subscriptions?user_id=eq.${encodeURIComponent(userId)}`,
        {
          method: 'PATCH',
          headers: getSupabaseServiceHeaders(serviceRoleKey, {
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          }),
          body: JSON.stringify({
            status: nextStatus,
            expires_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }),
        }
      );
    }
  } else if (event.type === 'invoice.paid') {
    const userId = obj?.metadata?.user_id || obj?.subscription_details?.metadata?.user_id;
    if (userId && UUID_REGEX.test(userId)) {
      const expiresAt = obj?.current_period_end
        ? new Date(obj.current_period_end * 1000).toISOString()
        : new Date(Date.now() + 30 * 86400000).toISOString();
      await fetch(`${supabaseUrl}/rest/v1/subscriptions?on_conflict=user_id`, {
        method: 'POST',
        headers: getSupabaseServiceHeaders(serviceRoleKey, {
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        }),
        body: JSON.stringify({
          user_id: userId,
          entitlement: 'plus',
          status: 'active',
          expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        }),
      });
    }
  }

  res.status(200).json({ received: true });
}
