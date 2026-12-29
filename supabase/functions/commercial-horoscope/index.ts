import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_SIGNS = new Set([
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
]);

function resolveReadingDate(
  period: "daily" | "weekly" | "monthly",
  dayParam?: string | null
): { readingDate: string; dateLabel: string; promptWindow: string } {
  const now = new Date();
  if (period === "weekly") {
    const dayOfWeek = now.getUTCDay(); // 0 = Sun, 1 = Mon, ...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diffToMonday));
    const sunday = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 6));
    const iso = monday.toISOString().slice(0, 10);
    const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    return {
      readingDate: iso,
      dateLabel: iso,
      promptWindow: `the week of ${fmt(monday)}–${fmt(sunday)}, ${sunday.getUTCFullYear()}`,
    };
  }
  if (period === "monthly") {
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const iso = first.toISOString().slice(0, 10);
    return {
      readingDate: iso,
      dateLabel: iso.slice(0, 7),
      promptWindow: first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
    };
  }
  if (dayParam === "yesterday") {
    now.setUTCDate(now.getUTCDate() - 1);
  } else if (dayParam === "tomorrow") {
    now.setUTCDate(now.getUTCDate() + 1);
  }
  const iso = now.toISOString().slice(0, 10);
  return {
    readingDate: iso,
    dateLabel: iso,
    promptWindow: now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }),
  };
}

function getSupabaseServiceHeaders(
  serviceRoleKey: string,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceRoleKey,
    ...extra,
  };
  if (!serviceRoleKey.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

const DAILY_VIBES = [
  "playful roast + self-aware humor (tease them gently like a best friend who knows their exact habits, then end with warmth)",
  "soft, poetic & slightly bittersweet (honest about quiet feelings, missing someone, or feeling out of sync — comforting, never depressing)",
  "main-character hype (confident, witty, cheering them on to stop shrinking themselves today)",
  "brutally relatable (call out the exact minor chaos like overthinking a text or pretending to be chill, funny and weirdly accurate)",
  "chaotic-good energy (light, cheeky, noticing a small plot twist or unexpected green flag right under their nose)",
  "quiet healing & gentle relief (unclench your jaw energy — exhale, let go of one imaginary argument, and stay soft)",
] as const;

function pickMoodVibe(sign: string, readingDate: string, period: string): string {
  const key = `${sign}:${readingDate}:${period}`;
  let h = 0;
  for (let i = 0; i < key.length; i += 1) {
    h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return DAILY_VIBES[h % DAILY_VIBES.length];
}

async function generateWithAi(params: {
  sign: string;
  system: "vedic" | "western";
  period: "daily" | "weekly" | "monthly";
  readingDate: string;
  promptWindow: string;
  language: string;
  siblingReadings?: Array<{ period: string; text: string }>;
  groqKey?: string;
  geminiKey?: string;
  openaiKey?: string;
}): Promise<{ text: string; provider: string; errors?: string[] }> {
  const errors: string[] = [];
  const systemTone =
    params.system === "vedic"
      ? "Vedic (Sidereal Lahiri / Jyotish) perspective grounded in practical mood, timing, and self-awareness"
      : "Western (Tropical) astrology perspective grounded in practical mood, relationships, and mindset";

  const langRule =
    params.language === "hi"
      ? "Write the response in natural Hindi (Devanagari), keeping the Zodiac sign name in English."
      : params.language === "bn"
      ? "Write the response in natural Bengali (বাংলা), keeping the Zodiac sign name in English."
      : params.language === "mr"
      ? "Write the response in natural Marathi (Devanagari), keeping the Zodiac sign name in English."
      : params.language === "ta"
      ? "Write the response in natural Tamil (தமிழ்), keeping the Zodiac sign name in English."
      : params.language === "gu"
      ? "Write the response in natural Gujarati (ગુજરાતી), keeping the Zodiac sign name in English."
      : "Write the response in English. Optionally weave in at most ONE light modern slang phrase ONLY if it feels effortless (like 'aura farming', 'clocking it', 'standing on business', 'low-key', or 'green flag') — never stack slang, never force it, and never mention generational labels.";

  const periodStructure =
    params.period === "weekly"
      ? "FOCUS: General 7-day mood, teamwork, and pacing arc ONLY. Describe broad energy shifts between early week, mid-week, and the weekend without predicting specific events. Do NOT give today-only tips or broad month-long prophecies."
      : params.period === "monthly"
      ? "FOCUS: Broad 30-day mindset and pacing theme ONLY. Contrast the general tone of the first half vs. second half of the month, highlight one growth theme (ambition, boundaries, or creativity), and note one general pacing habit to watch (like overcommitting). Do NOT mention 'today', 'this week', or specific predicted events."
      : "FOCUS: Keep it generalized, warm, and easy to relate to — describe the general mood of the day, the kind of energy around people/work, what mindset works best, and one short caution.";

  const antiRepeatBlock =
    params.siblingReadings && params.siblingReadings.length > 0
      ? ` ANTI-REPETITION (CRITICAL): Other tabs already cover the items below—do NOT repeat their main topic, planet, metaphor, advice, or wording: ${params.siblingReadings
          .map((s) => `[${s.period}]: "${s.text.slice(0, 260)}"`)
          .join(" | ")}`
      : "";

  const bannedPhrases =
    'AVOID CLICHÉS: Do NOT use generic filler phrases like "mindful timing", "streamline communication", "align your actions", "lunar hour", "karmic rhythm", "double-check messages", "positive energy", or "embrace the journey".';

  const noPredictionRule =
    'NO SPECIFIC FUTURE PREDICTIONS (CRITICAL): Never predict concrete upcoming events, exact times of day, or guaranteed outcomes. Never write things like "around lunch a coworker will ping you", "someone will text you tonight", "you will receive a call", or "this will tilt the room in your favor". Frame everything softly as general mood, tendency, or mindset (e.g. "you may feel...", "things may move smoother when...", "if work feels busy..."). Never assign weird timed homework or literal tasks (no "set a timer for 2 minutes", "stare at the screen", or "type out a phrase").';

  const moodVibe = pickMoodVibe(params.sign, params.readingDate, params.period);

  const cautionRule =
    params.period === "daily"
      ? params.language === "hi"
        ? " End with a NEW LINE starting strictly with '⚠️ सावधानी: ' followed by ONE simple practical watch-out (8-14 words)."
        : params.language === "bn"
        ? " End with a NEW LINE starting strictly with '⚠️ সতর্কতা: ' followed by ONE simple practical watch-out (8-14 words)."
        : params.language === "mr"
        ? " End with a NEW LINE starting strictly with '⚠️ काळजी: ' followed by ONE simple practical watch-out (8-14 words)."
        : params.language === "ta"
        ? " End with a NEW LINE starting strictly with '⚠️ கவனம்: ' followed by ONE simple practical watch-out (8-14 words)."
        : params.language === "gu"
        ? " End with a NEW LINE starting strictly with '⚠️ સાવધાની: ' followed by ONE simple practical watch-out (8-14 words)."
        : " End with a NEW LINE starting strictly with '⚠️ Caution: ' followed by ONE simple practical watch-out (8-14 words)."
      : "";

  const lengthRule =
    params.period === "daily"
      ? "Write 3 short, crystal-clear generalized sentences (plain everyday words, one simple idea per sentence) covering general mood, people/work vibe, and a helpful mindset — then the single ⚠️ line."
      : "Keep it 3-4 punchy sentences (65-100 words). End with one crisp, screenshot-worthy closing line.";

  const prompt = `Write a simple, practical, generalized ${params.period} horoscope for ${params.sign.toUpperCase()} covering ${params.promptWindow} using a ${systemTone}. TODAY'S MOOD LANE: ${moodVibe}. ${periodStructure}${antiRepeatBlock} ${noPredictionRule} ${bannedPhrases} PERSONAL VOICE: Write like a calm, honest, easy-to-understand friend — zero stiff textbook jargon, zero confusing metaphors, zero hype overload. Speak directly in second-person ("you" / "your"). Do NOT address the reader by their zodiac sign name or Sanskrit Rashi name (never write "Aries, today...", "Aquarius,...", "Kumbha Rashi", or "dear Leo"). Anchor it in broad everyday themes (focus, patience, rest, spending, boundaries, conversations). Include 1 subtle, natural emoji inside each sentence/bullet matching its theme (e.g., 💼 work, 💖 love, 💸 money, 🌿 rest, 💬 chat, 🧘 calm, ✨ focus) without spamming. ${lengthRule}${cautionRule} ${langRule} STRICT GUARDRAILS: No medical, legal, financial, death, self-harm, or fear-based predictions. No markdown headers, no hashtags.`;

  if (params.groqKey) {
    const models = [
      Deno.env.get("GROQ_MODEL")?.trim(),
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
    ].filter((m): m is string => Boolean(m));
    for (const model of models) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${params.groqKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.88,
          max_tokens: 1200,
          reasoning_effort: "low",
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
        };
        const choice = json.choices?.[0];
        const text = choice?.message?.content?.trim();
        if (text && choice?.finish_reason !== "length" && text.length >= 120 && /[.!?।]$/.test(text)) {
          return { text, provider: "Cosmic AI (Groq)" };
        }
        errors.push(`groq(${model}):truncated_or_empty`);
      } else {
        errors.push(`groq(${model}):${res.status}`);
      }
    }
  }

  if (params.geminiKey) {
    const models = [
      Deno.env.get("GEMINI_MODEL")?.trim(),
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
    ].filter((m): m is string => Boolean(m));
    for (const model of models) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": params.geminiKey,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.88, maxOutputTokens: 1600 },
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>;
        };
        const cand = json.candidates?.[0];
        const text = cand?.content?.parts?.[0]?.text?.trim();
        if (text && cand?.finishReason !== "MAX_TOKENS" && text.length >= 120 && /[.!?।]$/.test(text)) {
          return { text, provider: "Cosmic AI (Gemini)" };
        }
        errors.push(`gemini(${model}):truncated_or_empty`);
      } else {
        errors.push(`gemini(${model}):${res.status}`);
      }
    }
  }

  if (params.openaiKey) {
    const model = Deno.env.get("OPENAI_MODEL")?.trim() || "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.openaiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.75,
        max_tokens: 200,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (text) return { text, provider: "Cosmic AI (OpenAI)" };
      errors.push("openai:empty");
    } else {
      errors.push(`openai:${res.status}`);
    }
  }

  return { text: "", provider: "", errors };
}

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(astrodrop|daily-horoscope)[a-z0-9-]*\.vercel\.app$/i,
  /^http:\/\/localhost:\d+$/i,
  /^http:\/\/127\.0\.0\.1:\d+$/i,
];

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 10_000;
const inFlightGenerations = new Map<
  string,
  Promise<{ text: string; provider: string; errors?: string[] }>
>();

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
    return jsonResponse({ commercialConfigured: false, error: "Method not allowed" }, 405);
  }

  const forwardedParts = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    (forwardedParts.length > 0 ? forwardedParts[forwardedParts.length - 1] : "") ||
    "unknown";
  const limit = checkRateLimit(`comm:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return jsonResponse(
      { commercialConfigured: true, error: "Too many requests. Please slow down." },
      429,
      { "Retry-After": String(limit.retryAfterSec) }
    );
  }

  const url = new URL(req.url);
  const rawSign = (url.searchParams.get("sign") ?? "aries").toLowerCase().trim();
  const sign = ALLOWED_SIGNS.has(rawSign) ? rawSign : "aries";
  const system: "vedic" | "western" =
    url.searchParams.get("system") === "western" ? "western" : "vedic";
  const rawPeriod = url.searchParams.get("period");
  const period: "daily" | "weekly" | "monthly" =
    rawPeriod === "weekly" || rawPeriod === "monthly" ? rawPeriod : "daily";
  const rawLang = url.searchParams.get("lang") ?? "";
  const language = ["en", "hi", "bn", "mr", "ta", "gu"].includes(rawLang) ? rawLang : "en";
  const { readingDate, dateLabel, promptWindow } = resolveReadingDate(
    period,
    url.searchParams.get("day")
  );

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const navamshaKey = Deno.env.get("NAVAMSHA_API_KEY")?.trim();
  const prokeralaId = Deno.env.get("PROKERALA_CLIENT_ID")?.trim();
  const prokeralaSecret = Deno.env.get("PROKERALA_CLIENT_SECRET")?.trim();
  const groqKey = Deno.env.get("GROQ_API_KEY")?.trim();
  const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  const openaiKey = Deno.env.get("OPENAI_API_KEY")?.trim();

  // 1. Check Supabase cache first for ALL languages (prevents un-cached non-English AI quota drain)
  if (supabaseUrl && serviceKey) {
    try {
      const cacheRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_readings?select=reading_text,provider&reading_date=eq.${readingDate}&system=eq.${system}&sign=eq.${sign}&period=eq.${period}&language=eq.${language}&limit=1`,
        { headers: getSupabaseServiceHeaders(serviceKey) }
      );
      if (cacheRes.ok) {
        const rows = (await cacheRes.json()) as Array<{
          reading_text?: string;
          provider?: string;
        }>;
        const hit = rows?.[0];
        if (hit?.reading_text) {
          return jsonResponse({
            commercialConfigured: true,
            cached: true,
            provider: hit.provider || "Cosmic Daily Engine",
            dateLabel,
            readingText: hit.reading_text,
          });
        }
      }
    } catch {
      // Continue to upstream generation on cache miss/error
    }
  }

  if (
    !navamshaKey &&
    (!prokeralaId || !prokeralaSecret) &&
    !groqKey &&
    !geminiKey &&
    !openaiKey
  ) {
    return jsonResponse({
      commercialConfigured: false,
      supportedProviders: ["navamsha", "prokerala", "groq", "gemini", "openai"],
    });
  }

  try {
    let readingText = "";
    let provider = "Cosmic Daily Engine";

    if (navamshaKey && system === "vedic") {
      const upstream = await fetch(
        `https://api.navamsha.in/v1/horoscope/daily?sign=${encodeURIComponent(sign)}`,
        {
          headers: {
            Accept: "application/json",
            "x-api-key": navamshaKey,
          },
        }
      );
      if (upstream.ok) {
        const data = (await upstream.json()) as {
          prediction?: string;
          horoscope?: string;
        };
        readingText = (data.prediction || data.horoscope || "").trim();
        provider = "Navamsha Vedic";
      }
    } else if (prokeralaId && prokeralaSecret) {
      const tokenRes = await fetch("https://api.prokerala.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: prokeralaId,
          client_secret: prokeralaSecret,
        }).toString(),
      });
      if (tokenRes.ok) {
        const tokenJson = (await tokenRes.json()) as { access_token?: string };
        const horoscopeRes = await fetch(
          `https://api.prokerala.com/v2/horoscope/daily?sign=${encodeURIComponent(sign)}&datetime=${encodeURIComponent(new Date().toISOString())}`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${tokenJson.access_token}`,
            },
          }
        );
        if (horoscopeRes.ok) {
          const data = (await horoscopeRes.json()) as {
            data?: { daily_prediction?: { prediction?: string } };
          };
          readingText = data.data?.daily_prediction?.prediction?.trim() || "";
          provider = "Prokerala";
        }
      }
    }

    let diagnostic: string[] = [];
    if (!readingText && (groqKey || geminiKey || openaiKey)) {
      let siblingReadings: Array<{ period: string; text: string }> = [];
      if (supabaseUrl && serviceKey) {
        try {
          const sibRes = await fetch(
            `${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_readings?select=period,reading_text&system=eq.${system}&sign=eq.${sign}&language=eq.${language}&period=neq.${period}&order=reading_date.desc&limit=6`,
            { headers: getSupabaseServiceHeaders(serviceKey) }
          );
          if (sibRes.ok) {
            const sibRows = (await sibRes.json()) as Array<{
              period?: string;
              reading_text?: string;
            }>;
            const seen = new Set<string>();
            for (const row of sibRows) {
              if (row.period && row.reading_text && !seen.has(row.period)) {
                seen.add(row.period);
                siblingReadings.push({ period: row.period, text: row.reading_text });
              }
            }
          }
        } catch {
          // Non-fatal: proceed without sibling context
        }
      }

      const flightKey = `${readingDate}:${system}:${sign}:${period}:${language}`;
      let flight = inFlightGenerations.get(flightKey);
      if (!flight) {
        const globalGenLimit = checkRateLimit("comm-global-gen", 30, 60_000);
        if (!globalGenLimit.allowed) {
          return jsonResponse(
            {
              commercialConfigured: true,
              error: "Readings are busy right now. Please try again in a moment.",
            },
            429,
            { "Retry-After": String(globalGenLimit.retryAfterSec) }
          );
        }
        flight = generateWithAi({
          sign,
          system,
          period,
          readingDate,
          promptWindow,
          language,
          siblingReadings,
          groqKey,
          geminiKey,
          openaiKey,
        }).finally(() => {
          inFlightGenerations.delete(flightKey);
        });
        inFlightGenerations.set(flightKey, flight);
      }

      const ai = await flight;
      if (ai.text) {
        readingText = ai.text;
        provider = ai.provider;
      } else if (ai.errors?.length) {
        diagnostic = ai.errors;
      }
    }

    if (!readingText) {
      return jsonResponse({
        commercialConfigured: false,
        ...(diagnostic.length > 0 ? { diagnostic: diagnostic.join(", ") } : {}),
      });
    }

    if (supabaseUrl && serviceKey) {
      await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/daily_readings`, {
        method: "POST",
        headers: getSupabaseServiceHeaders(serviceKey, {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        }),
        body: JSON.stringify({
          reading_date: readingDate,
          system,
          sign,
          period,
          language,
          reading_text: readingText,
          provider,
        }),
      }).catch(() => {});
    }

    return jsonResponse({
      commercialConfigured: true,
      cached: false,
      provider,
      dateLabel,
      readingText,
    });
  } catch {
    return jsonResponse(
      {
        commercialConfigured: true,
        error: "Horoscope service is temporarily unavailable. Please try again shortly.",
      },
      502
    );
  }
});
