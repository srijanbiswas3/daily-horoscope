import "jsr:@supabase/functions-js/edge-runtime.d.ts";

interface RequestBody {
  language?: string;
  sign?: string;
  element?: string;
  rulingPlanet?: string;
  quality?: string;
  period?: string;
  name?: string;
  bday?: string;
  dob?: string;
  time?: string;
  birthTime?: string;
  birthPlace?: string;
  lifePath?: number;
  destinyNumber?: number;
  liveHoroscopeText?: string;
  natalSummary?: string;
  activeTransits?: string[];
  question?: string;
}

interface AiHoroscopeResponse {
  aiConfigured: boolean;
  provider?: "groq" | "gemini";
  vibeCheck?: string;
  pun?: string;
  receipts?: string;
  love?: string;
  career?: string;
  money?: string;
  wellness?: string;
  nextMove?: string;
  answer?: string;
  tokensRemaining?: number;
  error?: string;
}

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(astrodrop|daily-horoscope)[a-z0-9-]*\.vercel\.app$/i,
  /^http:\/\/localhost:\d+$/i,
  /^http:\/\/127\.0\.0\.1:\d+$/i,
];

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const allowedOrigin =
    origin && ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))
      ? origin
      : "https://astrodrop-app.vercel.app";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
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

async function verifyServerEntitlement(
  authHeader: string | null,
  isQuestionRequest: boolean
): Promise<{ allowed: boolean; reason?: string; userId?: string }> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return { allowed: true };
  }

  const token = authHeader?.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return { allowed: false, reason: "Sign in required." };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: serviceRoleKey,
    },
  });
  if (!userRes.ok) {
    return { allowed: false, reason: "Invalid or expired session." };
  }
  const userJson = (await userRes.json()) as { id?: string };
  if (!userJson.id) {
    return { allowed: false, reason: "User not found." };
  }

  if (isQuestionRequest) {
    const profRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userJson.id)}&select=tokens_balance`,
      { headers: getSupabaseServiceHeaders(serviceRoleKey) }
    );
    const profRows = profRes.ok
      ? ((await profRes.json()) as Array<{ tokens_balance?: number }>)
      : [];
    const balance = profRows[0]?.tokens_balance ?? 0;
    if (balance < 5) {
      return { allowed: false, reason: "Each question requires 5 Cosmic Tokens." };
    }
    return { allowed: true, userId: userJson.id };
  }

  const subRes = await fetch(
    `${supabaseUrl}/rest/v1/subscriptions?user_id=eq.${encodeURIComponent(userJson.id)}&select=status,expires_at`,
    { headers: getSupabaseServiceHeaders(serviceRoleKey) }
  );
  if (!subRes.ok) {
    return { allowed: false, reason: "Could not verify subscription." };
  }
  const rows = (await subRes.json()) as Array<{ status?: string; expires_at?: string | null }>;
  const sub = rows[0];
  if (!sub || (sub.status !== "active" && sub.status !== "trialing")) {
    return { allowed: false, reason: "Active Plus subscription required." };
  }
  if (sub.expires_at && new Date(sub.expires_at).getTime() <= Date.now()) {
    return { allowed: false, reason: "Your Plus subscription has expired." };
  }

  return { allowed: true, userId: userJson.id };
}

function buildSystemPrompt(language?: string): string {
  const langInstruction =
    language === "hi"
      ? "Respond in natural Hindi (Devanagari script), while keeping Zodiac sign names, Mulank, Kundli, and Cosmic Tokens in English."
      : language === "es"
      ? "Respond in natural Spanish, while keeping Zodiac sign names, Mulank, Kundli, and Cosmic Tokens in English."
      : language === "fr"
      ? "Respond in natural French, while keeping Zodiac sign names, Mulank, Kundli, and Cosmic Tokens in English."
      : "Respond in English.";
  return [
    "You are an astrology-savvy, witty bestie and cosmic translator.",
    "Rewrite/answer using ONLY the real astrological & numerology facts provided in the prompt plus the live horoscope text.",
    'STRICT GUARDRAILS: Never invent planetary transits, degrees, or medical/legal/financial advice. Never make fatalistic claims. Never label or refer to yourself or the style as "Gen-Z" or any generational label.',
    'Style rules: Speak naturally in a sharp, modern, conversational, relatable voice that feels effortless and witty, include ONE clever cosmic pun, and provide "receipts" (convincing real evidence tying their Name, Birthday, Birth Time if provided, Sun Sign, Element, Ruling Planet, Life Path, Name Destiny, and the live reading together).',
    langInstruction,
    "Return ONLY valid JSON with keys: vibeCheck (string, 2 sentences), pun (string, 1 punchy pun), receipts (string, 2 sentences citing real evidence), love (string, 1-2 sentences), career (string, 1-2 sentences), money (string, 1-2 sentences), wellness (string, 1-2 sentences), nextMove (string, 1 concrete action), answer (string, direct witty answer if a question was asked, else empty string).",
  ].join(" ");
}

function buildUserPrompt(body: RequestBody): string {
  return JSON.stringify({
    user: {
      name: body.name ?? "Friend",
      bday: body.bday ?? body.dob ?? "",
      time: body.time ?? body.birthTime ?? "",
      birthPlace: body.birthPlace ?? "",
      sign: body.sign ?? "",
      element: body.element ?? "",
      rulingPlanet: body.rulingPlanet ?? "",
      quality: body.quality ?? "",
      lifePathNumber: body.lifePath ?? null,
      nameDestinyNumber: body.destinyNumber ?? null,
    },
    period: body.period ?? "daily",
    natalPlacements: body.natalSummary ?? "",
    activeTransitsToday: body.activeTransits ?? [],
    liveHoroscopeText: body.liveHoroscopeText ?? "",
    userQuestion: body.question ?? "",
  });
}

async function callGroq(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const models = [
    Deno.env.get("GROQ_MODEL")?.trim(),
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
  ].filter((m): m is string => Boolean(m));

  let lastStatus = 0;
  for (const model of models) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 1400,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (response.ok) {
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (content) return content;
    } else {
      lastStatus = response.status;
    }
  }
  throw new Error(`Groq API error (${lastStatus || "empty"})`);
}

async function callGemini(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const models = [
    Deno.env.get("GEMINI_MODEL")?.trim(),
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
  ].filter((m): m is string => Boolean(m));

  let lastStatus = 0;
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1400,
          responseMimeType: "application/json",
        },
      }),
    });
    if (response.ok) {
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (content) return content;
    } else {
      lastStatus = response.status;
    }
  }
  throw new Error(`Gemini API error (${lastStatus || "empty"})`);
}

Deno.serve(async (req: Request) => {
  const baseHeaders = corsHeadersFor(req);
  const jsonResponse = (payload: unknown, status = 200, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...baseHeaders, "Content-Type": "application/json", ...extra },
    });

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: baseHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ aiConfigured: false, error: "Method not allowed" }, 405);
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const limit = checkRateLimit(`ai:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return jsonResponse(
      { aiConfigured: true, error: "Too many requests. Slow down and try again shortly." },
      429,
      { "Retry-After": String(limit.retryAfterSec) }
    );
  }

  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return jsonResponse({ aiConfigured: true, error: "Invalid JSON request body" }, 400);
  }

  if (!body.sign || !body.liveHoroscopeText) {
    return jsonResponse({ aiConfigured: true, error: "Missing sign or liveHoroscopeText" }, 400);
  }

  if (body.question && body.question.length > 280) {
    body.question = body.question.slice(0, 280);
  }
  if (body.liveHoroscopeText.length > 1500) {
    body.liveHoroscopeText = body.liveHoroscopeText.slice(0, 1500);
  }

  const authHeader = req.headers.get("authorization");
  const isQuestion = Boolean(body.question && body.question.trim().length > 0);
  const entitlement = await verifyServerEntitlement(authHeader, isQuestion);
  if (!entitlement.allowed) {
    return jsonResponse({ aiConfigured: true, error: entitlement.reason }, 403);
  }

  const groqKey = Deno.env.get("GROQ_API_KEY")?.trim();
  const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim();

  if (!groqKey && !geminiKey) {
    const payload: AiHoroscopeResponse = { aiConfigured: false };
    return jsonResponse(payload, 200);
  }

  const systemPrompt = buildSystemPrompt(body.language);
  const userPrompt = buildUserPrompt(body);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const bearer = authHeader?.replace(/^Bearer\s+/i, "").trim() ?? "";

  // Charge tokens atomically BEFORE calling upstream AI to stop parallel-request spam races.
  let tokensRemaining: number | undefined;
  let chargedTokens = false;
  if (isQuestion && supabaseUrl && serviceRoleKey && bearer) {
    const spendRes = await fetch(`${supabaseUrl}/rest/v1/rpc/spend_cosmic_tokens`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${bearer}`,
        apikey: serviceRoleKey,
      },
      body: JSON.stringify({
        p_cost: 5,
        p_feature: "ai_question",
        p_target_key: body.sign.toLowerCase(),
      }),
    });
    if (!spendRes.ok) {
      return jsonResponse(
        { aiConfigured: true, error: "Could not verify Cosmic Tokens right now." },
        502
      );
    }
    const spendJson = (await spendRes.json()) as { ok?: boolean; remaining?: number };
    if (!spendJson.ok) {
      return jsonResponse(
        { aiConfigured: true, error: "Each question requires 5 Cosmic Tokens." },
        403
      );
    }
    chargedTokens = true;
    if (typeof spendJson.remaining === "number") {
      tokensRemaining = spendJson.remaining;
    }
  }

  try {
    let rawJson = "";
    let provider: "groq" | "gemini" = "groq";

    if (groqKey) {
      try {
        rawJson = await callGroq(groqKey, systemPrompt, userPrompt);
        provider = "groq";
      } catch (groqErr) {
        if (!geminiKey) throw groqErr;
        rawJson = await callGemini(geminiKey, systemPrompt, userPrompt);
        provider = "gemini";
      }
    } else {
      rawJson = await callGemini(geminiKey!, systemPrompt, userPrompt);
      provider = "gemini";
    }

    const parsed = JSON.parse(rawJson) as Omit<AiHoroscopeResponse, "aiConfigured" | "provider">;

    if (isQuestion && supabaseUrl && serviceRoleKey && entitlement.userId) {
      const normalizedPeriod =
        body.period === "weekly" || body.period === "monthly" ? body.period : "daily";
      const normalizedLang =
        body.language === "hi" || body.language === "es" || body.language === "fr"
          ? body.language
          : "en";
      const savedAnswer = (parsed.answer || parsed.vibeCheck || "").trim();
      const trimmedQuestion = (body.question ?? "").trim().slice(0, 280);

      if (savedAnswer && trimmedQuestion) {
        await fetch(`${supabaseUrl}/rest/v1/ai_questions`, {
          method: "POST",
          headers: getSupabaseServiceHeaders(serviceRoleKey, {
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          }),
          body: JSON.stringify({
            user_id: entitlement.userId,
            sign: body.sign.toLowerCase(),
            period: normalizedPeriod,
            language: normalizedLang,
            question: trimmedQuestion,
            answer: savedAnswer,
            pun: parsed.pun?.trim() || null,
            receipts: parsed.receipts?.trim() || null,
            provider,
            tokens_cost: 5,
          }),
        }).catch(() => {});
      }
    }

    return jsonResponse({
      aiConfigured: true,
      provider,
      ...parsed,
      ...(typeof tokensRemaining === "number" ? { tokensRemaining } : {}),
    });
  } catch (err) {
    // Refund pre-charged tokens if upstream AI failed so users never lose tokens on an outage.
    if (chargedTokens && supabaseUrl && serviceRoleKey && entitlement.userId) {
      await fetch(`${supabaseUrl}/rest/v1/rpc/grant_cosmic_tokens`, {
        method: "POST",
        headers: getSupabaseServiceHeaders(serviceRoleKey, {
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({
          p_user_id: entitlement.userId,
          p_amount: 5,
        }),
      }).catch(() => {});
    }

    return jsonResponse(
      {
        aiConfigured: true,
        error: err instanceof Error ? err.message : "AI service unavailable",
      },
      502
    );
  }
});
