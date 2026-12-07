// Vercel Serverless Function: Verified Stripe Webhook Handler
// Verifies Stripe-Signature (HMAC-SHA256) and grants Plus subscriptions / Cosmic Tokens
// strictly on the server using SUPABASE_SERVICE_ROLE_KEY.

import crypto from 'crypto';
import { ApiReqLike, ApiResLike, getHeader } from './_security';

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

async function readRawBody(req: ApiReqLike & AsyncIterable<Buffer | string>): Promise<string> {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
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
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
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

  const rawBody = await readRawBody(req);
  if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
    res.status(400).json({ error: 'Invalid Stripe-Signature' });
    return;
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        payment_status?: string;
        metadata?: { user_id?: string; product_id?: string };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data?.object;
    const userId = session?.metadata?.user_id;
    const productId = session?.metadata?.product_id;
    const grant = productId ? PRODUCT_GRANTS[productId] : undefined;

    if (userId && grant && session?.payment_status === 'paid') {
      if (grant.activatePlus) {
        const expiresAt = grant.days
          ? new Date(Date.now() + grant.days * 86400000).toISOString()
          : null;

        await fetch(`${supabaseUrl}/rest/v1/subscriptions?on_conflict=user_id`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            Prefer: 'resolution=merge-duplicates',
          },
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
          headers: {
            'Content-Type': 'application/json',
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({
            p_user_id: userId,
            p_amount: grant.bonusTokens,
          }),
        });
      }
    }
  }

  res.status(200).json({ received: true });
}
