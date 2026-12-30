import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// AstroDrop Originals — Daily AI Comic Script Generator (shared cache in public.daily_memes).
// Generates 3 DISTINCT fresh comic scripts per sign per day in 1 tiny batched LLM call
// (12 calls/day TOTAL even at 100,000+ daily users!). Zero third-party Reddit/meme-api dependency.

const ALLOWED_SIGNS = new Set([
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
  "general",
]);

const SIGN_RULER: Record<string, string> = {
  aries: "mars", taurus: "venus", gemini: "mercury", cancer: "moon",
  leo: "sun", virgo: "mercury", libra: "venus", scorpio: "mars",
  sagittarius: "jupiter", capricorn: "saturn", aquarius: "saturn", pisces: "jupiter",
};

const SIGN_GLYPH: Record<string, string> = {
  aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋",
  leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏",
  sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓",
};

const VALID_PLANETS = new Set([
  "sun", "moon", "mercury", "venus", "mars", "jupiter",
  "saturn", "rahu", "ketu", "uranus", "neptune", "pluto", "me", "astrologer",
]);
const VALID_MOODS = new Set([
  "happy", "angry", "sad", "sarcastic", "smug", "panic",
  "deadpan", "shocked", "sleepy", "plotting", "love", "cool", "tired",
]);
const VALID_POSES = new Set([
  "wave", "shrug", "point", "facepalm", "armsUp", "sip", "typing", "crossed", "chill",
]);
const VALID_LEGS = new Set([
  "stand", "walk", "run", "jump", "kick", "lean", "sit",
]);
const PALETTES = ["violet", "gold", "teal", "rose", "indigo"] as const;

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(astrodrop|daily-horoscope)[a-z0-9-]*\.vercel\.app$/i,
  /^http:\/\/localhost:\d+$/i,
  /^http:\/\/127\.0\.0\.1:\d+$/i,
];

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 10_000;
const inFlight = new Map<string, Promise<ComicItem[]>>();

interface ComicItem {
  id: string;
  tag: string;
  emoji: string;
  layout: "dialogue" | "pov";
  setup: string;
  punchline: string;
  footer: string;
  palette: typeof PALETTES[number];
  leftPlanet: string;
  rightPlanet: string;
  leftLabel?: string;
  rightLabel?: string;
  setupSpeaker: "left" | "right";
  punchSpeaker: "left" | "right";
  leftMood: string;
  leftPose: string;
  leftLegs: string;
  rightMood: string;
  rightPose: string;
  rightLegs: string;
}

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

function sanitizeComics(raw: unknown, sign: string, dateIso: string): ComicItem[] {
  const ruler = SIGN_RULER[sign] ?? "sun";
  const signGlyph = SIGN_GLYPH[sign] ?? "✨";
  const arr = Array.isArray(raw) ? raw : [];
  const out: ComicItem[] = [];

  for (let i = 0; i < arr.length && out.length < 3; i += 1) {
    const item = arr[i] as Record<string, unknown>;
    if (!item || typeof item !== "object") continue;
    const setup = typeof item.setup === "string" ? item.setup.trim().slice(0, 88) : "";
    const punchline = typeof item.punchline === "string" ? item.punchline.trim().slice(0, 96) : "";
    if (!setup || !punchline) continue;

    const layout: "dialogue" | "pov" = item.layout === "pov" ? "pov" : "dialogue";
    const isMeVsSign = item.format === "me_vs_sign" || item.leftPlanet === "me";
    const isAstrologerVsMe = item.format === "astrologer_vs_me" || (item.leftPlanet === "astrologer" && item.rightPlanet === "me");
    const isGeneral = sign === "general";
    const coStarRaw = typeof item.coStar === "string" ? item.coStar.toLowerCase().trim() : "saturn";
    const coStar =
      VALID_PLANETS.has(coStarRaw) && coStarRaw !== ruler && coStarRaw !== "me"
        ? coStarRaw
        : ruler === "saturn"
          ? "moon"
          : "saturn";
    const leftPlanet = isAstrologerVsMe ? "astrologer" : isMeVsSign ? "me" : isGeneral ? "astrologer" : ruler;
    const rightPlanet = isAstrologerVsMe ? "me" : isMeVsSign ? ruler : isGeneral ? "me" : coStar;
    const defaultSetupSpeaker: "left" | "right" = isMeVsSign || isAstrologerVsMe ? "left" : "right";
    const setupSpeaker: "left" | "right" =
      item.setupSpeaker === "left" || item.setupSpeaker === "right"
        ? item.setupSpeaker
        : defaultSetupSpeaker;
    const punchSpeaker: "left" | "right" = setupSpeaker === "left" ? "right" : "left";

    const clean = (val: unknown, set: Set<string>, fallback: string) =>
      typeof val === "string" && set.has(val.trim()) ? val.trim() : fallback;

    out.push({
      id: `ai:${sign}:${dateIso}:${i}`,
      tag: isAstrologerVsMe || isGeneral
        ? "ASTROLOGER · COSMIC"
        : isMeVsSign
          ? `ME vs ${sign.toUpperCase()}`
          : `${sign.toUpperCase()} · ${ruler.toUpperCase()}`,
      emoji: typeof item.emoji === "string" && item.emoji.trim().length <= 6 ? item.emoji.trim() : "✨",
      layout,
      setup,
      punchline,
      footer: typeof item.footer === "string" ? item.footer.trim().slice(0, 38) : "AstroDrop daily mood",
      palette: PALETTES[i % PALETTES.length],
      leftPlanet,
      rightPlanet,
      leftLabel: isAstrologerVsMe || isGeneral
        ? "✦ ASTROLOGER"
        : isMeVsSign
          ? "ME"
          : undefined,
      rightLabel: isAstrologerVsMe || isGeneral
        ? "ME"
        : isMeVsSign
          ? `${signGlyph} ${sign.toUpperCase()}`
          : undefined,
      setupSpeaker,
      punchSpeaker,
      leftMood: clean(item.leftMood, VALID_MOODS, isMeVsSign ? "tired" : "sarcastic"),
      leftPose: clean(item.leftPose, VALID_POSES, isMeVsSign ? "shrug" : "shrug"),
      leftLegs: clean(item.leftLegs, VALID_LEGS, isMeVsSign ? "sit" : "stand"),
      rightMood: clean(item.rightMood, VALID_MOODS, "shocked"),
      rightPose: clean(item.rightPose, VALID_POSES, "crossed"),
      rightLegs: clean(item.rightLegs, VALID_LEGS, "lean"),
    });
  }
  return out;
}

async function generateDailyComics(sign: string, dateIso: string): Promise<ComicItem[]> {
  const ruler = SIGN_RULER[sign] ?? "sun";
  const groqKey = Deno.env.get("GROQ_API_KEY")?.trim();
  const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!groqKey && !geminiKey) return [];

  const prompt = [
    `Create 3 DIFFERENT, genuinely funny, short astrology meme comic scripts for ${sign.toUpperCase()} (ruling planet: ${ruler}) for ${dateIso}.`,
    `Comic 1 MUST have "format": "me_vs_sign", "layout": "dialogue", "setupSpeaker": "left" — a relatable human "ME" (left) vs ${sign.toUpperCase()} (right), e.g. ME: "trying to sleep at 11 PM" -> ${sign.toUpperCase()}: "<classic relatable ${sign} trait>".`,
    `Comic 2 MUST have "layout": "pov" (solo classic meme with white top banner like "POV: ..." and short bold punchline).`,
    `Comic 3 MUST have "layout": "dialogue" (2-planet banter between ${ruler} on the left and a coStar planet on the right).`,
    `Use relatable everyday humour (texting, sleep, coffee, deadlines, overthinking, cancelling plans, group chats, snacks). Zero offensive/NSFW/hate/medical content, zero predictions, zero generational labels.`,
    `Keep setup <= 55 chars, punchline <= 65 chars, footer <= 28 chars.`,
    `Pick ONLY from: coStar=${Array.from(VALID_PLANETS).filter((p) => p !== ruler && p !== "me").join("|")}; mood=${Array.from(VALID_MOODS).join("|")}; pose=${Array.from(VALID_POSES).join("|")}; legs=${Array.from(VALID_LEGS).join("|")}.`,
    `Return ONLY valid JSON: { "comics": [ { "format": "me_vs_sign"|"pov"|"planet_duo", "layout": "dialogue"|"pov", "emoji": "1 emoji", "setup": "...", "punchline": "...", "footer": "...", "coStar": "...", "setupSpeaker": "left"|"right", "leftMood": "...", "leftPose": "...", "leftLegs": "...", "rightMood": "...", "rightPose": "...", "rightLegs": "..." } ] }`,
  ].join(" ");

  try {
    if (groqKey) {
      const model = Deno.env.get("GROQ_MODEL")?.trim() || "openai/gpt-oss-120b";
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model,
          temperature: 0.95,
          max_tokens: 750,
          reasoning_effort: "low",
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as { comics?: unknown };
        const clean = sanitizeComics(parsed.comics, sign, dateIso);
        if (clean.length > 0) return clean;
      }
    }

    if (geminiKey) {
      const model = Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-3.5-flash-lite";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.95,
              maxOutputTokens: 800,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const parsed = JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}") as { comics?: unknown };
        const clean = sanitizeComics(parsed.comics, sign, dateIso);
        if (clean.length > 0) return clean;
      }
    }
  } catch {
    // Graceful fallback: client uses local AstroDrop Originals
  }
  return [];
}

const STOCK_START_UTC = Date.UTC(2027, 0, 1);
const STOCK_SIZE = 365;
const SAFE_SEED_RE = /^[a-zA-Z0-9:_-]{1,64}$/;
const SAFE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fnv1aHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function dayNumberFromIso(dateIso: string): number {
  const [y, m, d] = dateIso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * Deterministic per-user non-repeating rotation across the 365-comic 2027 stock.
 * - Different users of the same sign get different starting offsets (e.g. 5 Geminis -> 5 different comics).
 * - Each user advances +1 slot per calendar day, visiting all 365 unique comics before repeating.
 */
function pickStockDateForUser(sign: string, seed: string, dateIso: string): { slot: number; stockDate: string } {
  const userOffset = fnv1aHash(`${seed}:${sign}`) % STOCK_SIZE;
  const dayNum = dayNumberFromIso(dateIso);
  const slot = (((userOffset + dayNum) % STOCK_SIZE) + STOCK_SIZE) % STOCK_SIZE;
  const stockDate = new Date(STOCK_START_UTC + slot * 86_400_000).toISOString().slice(0, 10);
  return { slot, stockDate };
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

  const limit = checkRateLimit(`memes:${getClientIp(req)}`, 45, 60_000);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "Too many requests. Please slow down." },
      429,
      { "Retry-After": String(limit.retryAfterSec) }
    );
  }

  const url = new URL(req.url);
  const rawSign = (url.searchParams.get("sign") ?? "").toLowerCase().trim();
  const sign = ALLOWED_SIGNS.has(rawSign) ? rawSign : "aries";
  const rawDate = (url.searchParams.get("date") ?? "").trim();
  const requestDate = SAFE_DATE_RE.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10);
  const rawSeed = (url.searchParams.get("seed") ?? "").trim();
  const hasSeed = SAFE_SEED_RE.test(rawSeed);
  const cacheKey = `comic:${sign}`;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();

  // 1a. Per-user non-repeating stock lookup (0 LLM tokens — hits the 365-comic 2027 library directly!)
  if (hasSeed && supabaseUrl && serviceKey) {
    const { slot, stockDate } = pickStockDateForUser(sign, rawSeed, requestDate);
    try {
      const stockRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_memes?select=memes&meme_date=eq.${stockDate}&subreddit=eq.${encodeURIComponent(cacheKey)}&limit=1`,
        { headers: getSupabaseServiceHeaders(serviceKey) }
      );
      if (stockRes.ok) {
        const rows = (await stockRes.json()) as Array<{ memes?: ComicItem[] }>;
        const comics = rows?.[0]?.memes;
        if (Array.isArray(comics) && comics.length > 0) {
          return jsonResponse(
            { cached: true, slot, stockDate, comics },
            200,
            { "Cache-Control": "private, max-age=3600" }
          );
        }
      }
    } catch {
      // Fall through to today's shared row
    }
  }

  // 1b. Shared Supabase cache lookup (backwards-compatible when no seed is provided)
  const todayIso = new Date().toISOString().slice(0, 10);
  if (supabaseUrl && serviceKey) {
    try {
      const cacheRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_memes?select=memes&meme_date=eq.${todayIso}&subreddit=eq.${encodeURIComponent(cacheKey)}&limit=1`,
        { headers: getSupabaseServiceHeaders(serviceKey) }
      );
      if (cacheRes.ok) {
        const rows = (await cacheRes.json()) as Array<{ memes?: ComicItem[] }>;
        const cached = rows?.[0]?.memes;
        if (Array.isArray(cached) && cached.length > 0) {
          return jsonResponse({ cached: true, comics: cached });
        }
      }
    } catch {
      // Fall through to generation
    }
  }

  // 2. Single-flight AI generation so simultaneous requests share 1 upstream call
  const flightKey = `${todayIso}:${cacheKey}`;
  let flight = inFlight.get(flightKey);
  if (!flight) {
    flight = (async () => {
      const comics = await generateDailyComics(sign, todayIso);
      if (comics.length > 0 && supabaseUrl && serviceKey) {
        await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_memes`, {
          method: "POST",
          headers: getSupabaseServiceHeaders(serviceKey, {
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates",
          }),
          body: JSON.stringify({
            meme_date: todayIso,
            subreddit: cacheKey,
            memes: comics,
          }),
        }).catch(() => {});
      }
      return comics;
    })().finally(() => {
      inFlight.delete(flightKey);
    });
    inFlight.set(flightKey, flight);
  }

  const comics = await flight;
  return jsonResponse({ cached: false, comics });
});
