import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Shared Daily Meme Cache Edge Function
// Fetches approved astrology & compatibility subreddits from meme-api.com ONCE per day
// and caches them in public.daily_memes so 1 fetch serves 1,000+ daily users without 429s.

const ALLOWED_SUBREDDITS = new Map<string, string>([
  ["zodiacmemes", "zodiacmemes"],
  ["astrologymemes", "astrologymemes"],
  ["horoscopememes", "horoscopememes"],
  ["taurusmemes", "taurusmemes"],
  ["leomemes", "leomemes"],
  ["capricornmemes", "capricornmemes"],
  ["aquariusmemes", "aquariusmemes"],
  ["relationshipmemes", "RelationshipMemes"],
  ["datingmemes", "datingmemes"],
  ["marriagememes", "MarriageMemes"],
  ["workmemes", "workmemes"],
  ["corporatememes", "CorporateMemes"],
  ["friendsmemes", "friendsmemes"],
  ["wholesomememes", "wholesomememes"],
  ["siblingmemes", "siblingmemes"],
]);

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(astrodrop|daily-horoscope)[a-z0-9-]*\.vercel\.app$/i,
  /^http:\/\/localhost:\d+$/i,
  /^http:\/\/127\.0\.0\.1:\d+$/i,
];

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 10_000;
const inFlight = new Map<string, Promise<unknown[]>>();

function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const allowedOrigin =
    origin && ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))
      ? origin
      : "https://astrodrop-app.vercel.app";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    Vary: "Origin",
  };
}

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

function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size > 2000) {
    for (const [k, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(k);
    }
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req: Request): string {
  const forwardedParts = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    (forwardedParts.length > 0 ? forwardedParts[forwardedParts.length - 1] : "") ||
    "unknown"
  );
}

interface RawMeme {
  postLink?: string;
  subreddit?: string;
  title?: string;
  url?: string;
  nsfw?: boolean;
  spoiler?: boolean;
  author?: string;
  ups?: number;
}

const IMAGE_URL_RE = /^https:\/\/.+\.(jpg|jpeg|png|webp)(\?.*)?$/i;

function sanitizeMemes(list: RawMeme[]): RawMeme[] {
  return list
    .filter((m) => m && !m.nsfw && !m.spoiler && typeof m.url === "string" && IMAGE_URL_RE.test(m.url.trim()))
    .slice(0, 50)
    .map((m) => ({
      postLink: typeof m.postLink === "string" ? m.postLink.trim().slice(0, 300) : "",
      subreddit: typeof m.subreddit === "string" ? m.subreddit.trim().slice(0, 48) : "",
      title: typeof m.title === "string" ? m.title.trim().slice(0, 220) : "",
      url: m.url!.trim().slice(0, 400),
      nsfw: false,
      spoiler: false,
      author: typeof m.author === "string" ? m.author.trim().slice(0, 60) : "reddit",
      ups: typeof m.ups === "number" && Number.isFinite(m.ups) ? m.ups : 0,
    }));
}

async function fetchUpstream(canonicalSub: string, count: number): Promise<RawMeme[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      `https://meme-api.com/gimme/${encodeURIComponent(canonicalSub)}/${count}`,
      {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { memes?: RawMeme[] };
    return Array.isArray(json.memes) ? sanitizeMemes(json.memes) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req: Request) => {
  const corsHeaders = corsHeadersFor(req);
  const jsonResponse = (payload: unknown, status = 200, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json", ...extra },
    });

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const limit = checkRateLimit(`memes:${getClientIp(req)}`, 60, 60_000);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "Too many requests. Please slow down." },
      429,
      { "Retry-After": String(limit.retryAfterSec) }
    );
  }

  const url = new URL(req.url);
  const subKey = (url.searchParams.get("sub") ?? "").toLowerCase().trim();
  const canonicalSub = ALLOWED_SUBREDDITS.get(subKey);
  if (!canonicalSub) {
    return jsonResponse({ error: "Unsupported subreddit" }, 400);
  }

  const rawCount = Number(url.searchParams.get("count") ?? "30");
  const count = Number.isFinite(rawCount) ? Math.min(50, Math.max(10, Math.trunc(rawCount))) : 30;
  const todayIso = new Date().toISOString().slice(0, 10);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();

  // 1. Shared Supabase cache lookup (serves 1,000+ users/day from 1 fetch)
  if (supabaseUrl && serviceKey) {
    try {
      const cacheRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_memes?select=memes&meme_date=eq.${todayIso}&subreddit=eq.${encodeURIComponent(subKey)}&limit=1`,
        { headers: getSupabaseServiceHeaders(serviceKey) }
      );
      if (cacheRes.ok) {
        const rows = (await cacheRes.json()) as Array<{ memes?: unknown[] }>;
        const cachedMemes = rows?.[0]?.memes;
        if (Array.isArray(cachedMemes) && cachedMemes.length > 0) {
          return jsonResponse({ cached: true, memes: cachedMemes });
        }
      }
    } catch {
      // Fall through to upstream fetch on transient cache error
    }
  }

  // 2. Single-flight upstream fetch so concurrent cache misses trigger only 1 proxy request
  const flightKey = `${todayIso}:${subKey}`;
  let flight = inFlight.get(flightKey);
  if (!flight) {
    flight = (async () => {
      const fetched = await fetchUpstream(canonicalSub, Math.max(count, 40));
      if (fetched.length > 0 && supabaseUrl && serviceKey) {
        await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_memes`, {
          method: "POST",
          headers: getSupabaseServiceHeaders(serviceKey, {
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates",
          }),
          body: JSON.stringify({
            meme_date: todayIso,
            subreddit: subKey,
            memes: fetched,
          }),
        }).catch(() => {});
      }
      return fetched;
    })().finally(() => {
      inFlight.delete(flightKey);
    });
    inFlight.set(flightKey, flight);
  }

  const memes = await flight;
  return jsonResponse({ cached: false, memes });
});
