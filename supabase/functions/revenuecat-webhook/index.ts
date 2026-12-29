import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Supabase Edge Function: RevenueCat Webhook for Google Play / App Store In-App Purchases
// Configure these secrets in Supabase Dashboard -> Edge Function Secrets:
//   - REVENUECAT_WEBHOOK_SECRET  (matching Authorization header configured in RevenueCat dashboard)
//   - SUPABASE_URL               (auto-provided by Supabase)
//   - SUPABASE_SERVICE_ROLE_KEY  (auto-provided by Supabase)

const PRODUCT_GRANTS: Record<
  string,
  { activatePlus: boolean; bonusTokens: number; days?: number }
> = {
  combo_annual: { activatePlus: true, bonusTokens: 50, days: 365 },
  combo_starter: { activatePlus: true, bonusTokens: 40, days: 30 },
  combo_monthly: { activatePlus: true, bonusTokens: 15, days: 30 },
  pack_10: { activatePlus: false, bonusTokens: 10 },
  pack_30: { activatePlus: false, bonusTokens: 30 },
  pack_100: { activatePlus: false, bonusTokens: 100 },
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSupabaseServiceHeaders(
  serviceRoleKey: string,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = { apikey: serviceRoleKey, ...extra };
  if (!serviceRoleKey.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

interface RevenueCatEvent {
  id?: string;
  type?: string;
  app_user_id?: string;
  product_id?: string;
  expiration_at_ms?: number | null;
}

Deno.serve(async (req: Request) => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        "Content-Type": "application/json",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const webhookSecret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET")?.trim();
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return json({ error: "Webhook verification not configured" }, 503);
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const presented = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!presented || !timingSafeEqualStr(presented, webhookSecret)) {
    return json({ error: "Unauthorized" }, 401);
  }

  const contentLen = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLen) && contentLen > 256 * 1024) {
    return json({ error: "Payload too large" }, 413);
  }

  let payload: { event?: RevenueCatEvent };
  try {
    const rawText = await req.text();
    if (rawText.length > 256 * 1024) {
      return json({ error: "Payload too large" }, 413);
    }
    payload = JSON.parse(rawText) as { event?: RevenueCatEvent };
  } catch {
    return json({ error: "Invalid JSON payload" }, 400);
  }

  const ev = payload.event;
  if (!ev || !ev.id || !ev.type) {
    return json({ error: "Missing event id or type" }, 400);
  }

  const userId = (ev.app_user_id ?? "").trim();
  if (!UUID_REGEX.test(userId)) {
    // Ignore anonymous/test RevenueCat IDs that don't map to a Supabase auth user
    return json({ received: true, ignored: true });
  }

  // Idempotency guard: claim event.id once so RevenueCat retries never double-grant tokens
  const claimRes = await fetch(`${supabaseUrl}/rest/v1/revenuecat_webhook_events`, {
    method: "POST",
    headers: getSupabaseServiceHeaders(serviceRoleKey, {
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    }),
    body: JSON.stringify({
      event_id: ev.id,
      event_type: ev.type,
    }),
  });
  if (claimRes.status === 409) {
    return json({ received: true, duplicate: true });
  }
  if (!claimRes.ok) {
    return json({ error: "Could not record webhook idempotency" }, 503);
  }

  const grant = ev.product_id ? PRODUCT_GRANTS[ev.product_id] : undefined;
  const expiresAtIso =
    typeof ev.expiration_at_ms === "number" && ev.expiration_at_ms > 0
      ? new Date(ev.expiration_at_ms).toISOString()
      : grant?.days
      ? new Date(Date.now() + grant.days * 86400000).toISOString()
      : null;

  if (
    ev.type === "INITIAL_PURCHASE" ||
    ev.type === "RENEWAL" ||
    ev.type === "NON_RENEWING_PURCHASE" ||
    ev.type === "PRODUCT_CHANGE" ||
    ev.type === "UNCANCELLATION"
  ) {
    if (grant?.activatePlus) {
      await fetch(`${supabaseUrl}/rest/v1/subscriptions?on_conflict=user_id`, {
        method: "POST",
        headers: getSupabaseServiceHeaders(serviceRoleKey, {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        }),
        body: JSON.stringify({
          user_id: userId,
          entitlement: "plus",
          status: "active",
          expires_at: expiresAtIso,
          updated_at: new Date().toISOString(),
        }),
      });
    }

    if (
      grant &&
      grant.bonusTokens > 0 &&
      (ev.type === "INITIAL_PURCHASE" ||
        ev.type === "RENEWAL" ||
        ev.type === "NON_RENEWING_PURCHASE")
    ) {
      await fetch(`${supabaseUrl}/rest/v1/rpc/grant_cosmic_tokens`, {
        method: "POST",
        headers: getSupabaseServiceHeaders(serviceRoleKey, {
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({
          p_user_id: userId,
          p_amount: grant.bonusTokens,
        }),
      });
    }
  } else if (
    ev.type === "EXPIRATION" ||
    ev.type === "BILLING_ISSUE" ||
    ev.type === "CANCELLATION"
  ) {
    const nextStatus = ev.type === "BILLING_ISSUE" || ev.type === "EXPIRATION" ? "expired" : "canceled";
    const nextExpires =
      ev.type === "CANCELLATION" && expiresAtIso
        ? expiresAtIso
        : new Date().toISOString();
    await fetch(
      `${supabaseUrl}/rest/v1/subscriptions?user_id=eq.${encodeURIComponent(userId)}`,
      {
        method: "PATCH",
        headers: getSupabaseServiceHeaders(serviceRoleKey, {
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        }),
        body: JSON.stringify({
          status: nextStatus,
          expires_at: nextExpires,
          updated_at: new Date().toISOString(),
        }),
      }
    );
  }

  return json({ received: true });
});
