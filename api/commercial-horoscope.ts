// Commercial & Server-Cached Astrology API Proxy (Vercel Serverless Function)
// 1) Checks Supabase `public.daily_readings` cache for (reading_date, system, sign, period).
// 2) On cache miss, uses NAVAMSHA_API_KEY, PROKERALA_CLIENT_ID/SECRET, GEMINI_API_KEY, or OPENAI_API_KEY,
//    then caches the reading in Supabase so 1 generation serves all users for that sign+system+day.

import {
  applySecurityCors,
  checkRateLimit,
  getClientIp,
  getSupabaseServiceHeaders,
} from './_security';

interface ReqLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | undefined>;
  socket?: { remoteAddress?: string };
}

interface ResLike {
  status: (code: number) => ResLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

const ALLOWED_SIGNS = new Set([
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
]);

function resolveReadingDate(
  period: 'daily' | 'weekly' | 'monthly',
  dayParam?: string
): { readingDate: string; dateLabel: string; promptWindow: string } {
  const now = new Date();
  if (period === 'weekly') {
    const dayOfWeek = now.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diffToMonday));
    const sunday = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 6));
    const iso = monday.toISOString().slice(0, 10);
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return {
      readingDate: iso,
      dateLabel: iso,
      promptWindow: `the week of ${fmt(monday)}–${fmt(sunday)}, ${sunday.getUTCFullYear()}`,
    };
  }
  if (period === 'monthly') {
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const iso = first.toISOString().slice(0, 10);
    return {
      readingDate: iso,
      dateLabel: iso.slice(0, 7),
      promptWindow: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
    };
  }
  if (dayParam === 'yesterday') {
    now.setUTCDate(now.getUTCDate() - 1);
  } else if (dayParam === 'tomorrow') {
    now.setUTCDate(now.getUTCDate() + 1);
  }
  const iso = now.toISOString().slice(0, 10);
  return {
    readingDate: iso,
    dateLabel: iso,
    promptWindow: now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

const DAILY_VIBES = [
  'playful roast + self-aware humor (tease them gently like a best friend who knows their exact habits, then end with warmth)',
  'soft, poetic & slightly bittersweet (honest about quiet feelings, missing someone, or feeling out of sync — comforting, never depressing)',
  'main-character hype (confident, witty, cheering them on to stop shrinking themselves today)',
  'brutally relatable (call out the exact minor chaos like overthinking a text or pretending to be chill, funny and weirdly accurate)',
  'chaotic-good energy (light, cheeky, noticing a small plot twist or unexpected green flag right under their nose)',
  'quiet healing & gentle relief (unclench your jaw energy — exhale, let go of one imaginary argument, and stay soft)',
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
  system: 'vedic' | 'western';
  period: 'daily' | 'weekly' | 'monthly';
  readingDate: string;
  promptWindow: string;
  language: string;
  siblingReadings?: { period: string; text: string }[];
  groqKey?: string;
  geminiKey?: string;
  openaiKey?: string;
}): Promise<{ text: string; provider: string; errors?: string[] }> {
  const errors: string[] = [];
  const systemTone =
    params.system === 'vedic'
      ? 'Vedic (Sidereal Lahiri / Jyotish) perspective grounded in practical mood, timing, and self-awareness'
      : 'Western (Tropical) astrology perspective grounded in practical mood, relationships, and mindset';

  const langRule =
    params.language === 'hi'
      ? 'Write the response in natural Hindi (Devanagari), keeping the Zodiac sign name in English.'
      : params.language === 'bn'
        ? 'Write the response in natural Bengali (বাংলা), keeping the Zodiac sign name in English.'
        : params.language === 'mr'
          ? 'Write the response in natural Marathi (Devanagari), keeping the Zodiac sign name in English.'
          : params.language === 'ta'
            ? 'Write the response in natural Tamil (தமிழ்), keeping the Zodiac sign name in English.'
            : params.language === 'gu'
              ? 'Write the response in natural Gujarati (ગુજરાતી), keeping the Zodiac sign name in English.'
      : "Write the response in English. Optionally weave in at most ONE light modern slang phrase ONLY if it feels effortless (like 'aura farming', 'clocking it', 'standing on business', 'low-key', or 'green flag') — never stack slang, never force it, and never mention generational labels.";

  const periodStructure =
    params.period === 'weekly'
      ? 'FOCUS: 7-day social, teamwork, and pacing arc ONLY. Contrast early week momentum, a mid-week shift (Wed-Thu), and a concrete weekend recharge/relationship moment. Do NOT give today-only tips or broad month-long career prophecies.'
      : params.period === 'monthly'
        ? 'FOCUS: Big-picture 30-day chapter ONLY. Contrast the first half vs. second half of the month, highlight one growth area (ambition, boundaries, or creative direction), and warn of one monthly pacing trap (like overcommitting). Do NOT mention \'today\', \'this week\', or daily habits/errands.'
        : 'FOCUS: Simple, easy-to-read DAILY points in plain everyday words with STRICT non-overlapping lanes: Look out for = what might happen (surprise/shift/moment); Love & People = partner/friend/family/text vibe; Good to do = one easy win; Avoid = one specific habit or mistake to skip; Emotion check = inner mood & patience tip; Caution = the single biggest watch-out (never repeat Avoid).';

  const antiRepeatBlock =
    params.siblingReadings && params.siblingReadings.length > 0
      ? ` ANTI-REPETITION (CRITICAL): Other tabs already cover the items below—do NOT repeat their main topic, planet, metaphor, advice, or wording: ${params.siblingReadings
        .map((s) => `[${s.period}]: "${s.text.slice(0, 260)}"`)
        .join(' | ')}`
      : '';

  const bannedPhrases =
    'AVOID CLICHÉS: Do NOT use generic filler phrases like "mindful timing", "streamline communication", "align your actions", "lunar hour", "karmic rhythm", "double-check messages", "positive energy", or "embrace the journey".';

  const moodVibe = pickMoodVibe(params.sign, params.readingDate, params.period);

  const cautionRule =
    params.period === 'daily'
      ? params.language === 'hi'
        ? " Output EXACTLY 6 short lines in plain simple Hindi ending with a danda (।), NEVER repeating ideas across lines:\n👀 ध्यान रखें: <what may happen, 7-13 words>\n💬 प्यार और लोग: <partner/friends/text vibe, 7-13 words>\n✅ क्या करें: <one easy win, 7-13 words>\n🚫 बचें: <one habit to skip, 7-13 words>\n🧠 मन का हाल: <mood & patience cue, 7-13 words>\n⚠️ सावधानी: <single biggest watch-out, 7-13 words>"
        : params.language === 'bn'
          ? " Output EXACTLY 6 short lines in plain simple Bengali ending with a danda (।), NEVER repeating ideas across lines:\n👀 খেয়াল রাখুন: <what may happen, 7-13 words>\n💬 প্রেম ও মানুষ: <partner/friends/text vibe, 7-13 words>\n✅ করলে ভালো: <one easy win, 7-13 words>\n🚫 এড়িয়ে চলুন: <one habit to skip, 7-13 words>\n🧠 মনের অবস্থা: <mood & patience cue, 7-13 words>\n⚠️ সতর্কতা: <single biggest watch-out, 7-13 words>"
          : params.language === 'mr'
            ? " Output EXACTLY 6 short lines in plain simple Marathi ending with a period (.), NEVER repeating ideas across lines:\n👀 लक्ष ठेवा: <what may happen, 7-13 words>\n💬 प्रेम आणि लोक: <partner/friends/text vibe, 7-13 words>\n✅ काय करावे: <one easy win, 7-13 words>\n🚫 टाळा: <one habit to skip, 7-13 words>\n🧠 मनाची स्थिती: <mood & patience cue, 7-13 words>\n⚠️ काळजी: <single biggest watch-out, 7-13 words>"
            : params.language === 'ta'
              ? " Output EXACTLY 6 short lines in plain simple Tamil ending with a period (.), NEVER repeating ideas across lines:\n👀 கவனிக்க வேண்டியவை: <what may happen, 7-13 words>\n💬 காதல் & உறவுகள்: <partner/friends/text vibe, 7-13 words>\n✅ செய்யலாம்: <one easy win, 7-13 words>\n🚫 தவிர்க்கவும்: <one habit to skip, 7-13 words>\n🧠 மனநிலை: <mood & patience cue, 7-13 words>\n⚠️ கவனம்: <single biggest watch-out, 7-13 words>"
              : params.language === 'gu'
                ? " Output EXACTLY 6 short lines in plain simple Gujarati ending with a period (.), NEVER repeating ideas across lines:\n👀 ધ્યાન રાખો: <what may happen, 7-13 words>\n💬 પ્રેમ અને લોકો: <partner/friends/text vibe, 7-13 words>\n✅ શું કરવું: <one easy win, 7-13 words>\n🚫 ટાળો: <one habit to skip, 7-13 words>\n🧠 મનની સ્થિતિ: <mood & patience cue, 7-13 words>\n⚠️ સાવધાની: <single biggest watch-out, 7-13 words>"
                : " Output EXACTLY 6 short, crystal-clear lines in simple everyday English ending each with a period (.), NEVER repeating ideas across lines:\n👀 Look out for: <what may happen today, 7-12 words>\n💬 Love & People: <partner/friend/family/text vibe, 7-12 words>\n✅ Good to do: <one easy win today, 7-12 words>\n🚫 Avoid: <one habit/temptation to skip, 7-12 words>\n🧠 Emotion check: <inner mood & patience cue, 7-12 words>\n⚠️ Caution: <single biggest watch-out, 7-12 words>"
      : '';

  const lengthRule =
    params.period === 'daily'
      ? 'Keep each of the 6 lines short, distinct, and easy to understand at a glance (no heavy vocabulary or long poetic metaphors).'
      : 'Keep it 3-4 punchy sentences (65-100 words). End with one crisp, screenshot-worthy closing line.';

  const prompt = `Write a simple, practical ${params.period} horoscope for ${params.sign.toUpperCase()} covering ${params.promptWindow} using a ${systemTone}. TODAY'S MOOD LANE: ${moodVibe}. ${periodStructure}${antiRepeatBlock} ${bannedPhrases} PERSONAL VOICE: Write like a calm, honest, easy-to-understand friend — zero stiff textbook jargon, zero confusing metaphors, zero hype overload. Speak directly in second-person ("you" / "your"). Do NOT address the reader by their zodiac sign name or Sanskrit Rashi name (never write "Aries, today...", "Aquarius,...", "Kumbha Rashi", or "dear Leo"). Anchor it in everyday life (texts, work, friends, rest, patience, spending). ${lengthRule}${cautionRule} ${langRule} STRICT GUARDRAILS: No medical, legal, financial, death, self-harm, or fear-based predictions. No markdown headers, no hashtags, no extra emojis beyond the 6 line prefixes.`;

  if (params.groqKey) {
    const model = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.groqKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.88,
        max_tokens: 1200,
        reasoning_effort: 'low',
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        choices?: { finish_reason?: string; message?: { content?: string } }[];
      };
      const choice = json.choices?.[0];
      const text = choice?.message?.content?.trim();
      if (text && choice?.finish_reason !== 'length' && text.length >= 120 && /[.!?।]$/.test(text)) {
        return { text, provider: 'Cosmic AI (Groq)' };
      }
      errors.push('groq:truncated_or_empty');
    } else {
      errors.push(`groq:${res.status}`);
    }
  }

  if (params.geminiKey) {
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.geminiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.88, maxOutputTokens: 1600 },
        }),
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
      };
      const cand = json.candidates?.[0];
      const text = cand?.content?.parts?.[0]?.text?.trim();
      if (text && cand?.finishReason !== 'MAX_TOKENS' && text.length >= 120 && /[.!?।]$/.test(text)) {
        return { text, provider: 'Cosmic AI (Gemini)' };
      }
      errors.push('gemini:truncated_or_empty');
    } else {
      errors.push(`gemini:${res.status}`);
    }
  }

  if (params.openaiKey) {
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.openaiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.75,
        max_tokens: 200,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (text) return { text, provider: 'Cosmic AI (OpenAI)' };
      errors.push('openai:empty');
    } else {
      errors.push(`openai:${res.status}`);
    }
  }

  return { text: '', provider: '', errors };
}

export default async function handler(req: ReqLike, res: ResLike) {
  applySecurityCors(req, res, 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ commercialConfigured: false, error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`comm:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    res.status(429).json({ commercialConfigured: true, error: 'Too many requests. Please slow down.' });
    return;
  }

  const rawSign = (req.query?.sign ?? 'aries').toLowerCase().trim();
  const sign = ALLOWED_SIGNS.has(rawSign) ? rawSign : 'aries';
  const system: 'vedic' | 'western' =
    req.query?.system === 'western' ? 'western' : 'vedic';
  const period: 'daily' | 'weekly' | 'monthly' =
    req.query?.period === 'weekly' || req.query?.period === 'monthly'
      ? req.query.period
      : 'daily';
  const language = ['en', 'hi', 'bn', 'mr', 'ta', 'gu'].includes(req.query?.lang ?? '')
    ? (req.query?.lang as string)
    : 'en';
  const { readingDate, dateLabel, promptWindow } = resolveReadingDate(
    period,
    req.query?.day
  );

  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() || process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const navamshaKey = process.env.NAVAMSHA_API_KEY?.trim();
  const prokeralaId = process.env.PROKERALA_CLIENT_ID?.trim();
  const prokeralaSecret = process.env.PROKERALA_CLIENT_SECRET?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  // 1. Check Supabase cache first for ALL languages (prevents un-cached non-English AI quota drain)
  if (supabaseUrl && serviceKey) {
    try {
      const cacheRes = await fetch(
        `${supabaseUrl.replace(/\/$/, '')}/rest/v1/daily_readings?select=reading_text,provider&reading_date=eq.${readingDate}&system=eq.${system}&sign=eq.${sign}&period=eq.${period}&language=eq.${language}&limit=1`,
        {
          headers: getSupabaseServiceHeaders(serviceKey),
        }
      );
      if (cacheRes.ok) {
        const rows = (await cacheRes.json()) as {
          reading_text?: string;
          provider?: string;
        }[];
        const hit = rows?.[0];
        if (hit?.reading_text) {
          res.status(200).json({
            commercialConfigured: true,
            cached: true,
            provider: hit.provider || 'Cosmic Daily Engine',
            dateLabel,
            readingText: hit.reading_text,
          });
          return;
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
    res.status(200).json({
      commercialConfigured: false,
      supportedProviders: ['navamsha', 'prokerala', 'groq', 'gemini', 'openai'],
    });
    return;
  }

  try {
    let readingText = '';
    let provider = 'Cosmic Daily Engine';

    if (navamshaKey && system === 'vedic') {
      const upstream = await fetch(
        `https://api.navamsha.in/v1/horoscope/daily?sign=${encodeURIComponent(sign)}`,
        {
          headers: {
            Accept: 'application/json',
            'x-api-key': navamshaKey,
          },
        }
      );
      if (upstream.ok) {
        const data = (await upstream.json()) as {
          prediction?: string;
          horoscope?: string;
        };
        readingText = (data.prediction || data.horoscope || '').trim();
        provider = 'Navamsha Vedic';
      }
    } else if (prokeralaId && prokeralaSecret) {
      const tokenRes = await fetch('https://api.prokerala.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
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
              Accept: 'application/json',
              Authorization: `Bearer ${tokenJson.access_token}`,
            },
          }
        );
        if (horoscopeRes.ok) {
          const data = (await horoscopeRes.json()) as {
            data?: { daily_prediction?: { prediction?: string } };
          };
          readingText = data.data?.daily_prediction?.prediction?.trim() || '';
          provider = 'Prokerala';
        }
      }
    }

    let diagnostic: string[] = [];
    if (!readingText && (groqKey || geminiKey || openaiKey)) {
      const siblingReadings: { period: string; text: string }[] = [];
      if (supabaseUrl && serviceKey) {
        try {
          const sibRes = await fetch(
            `${supabaseUrl.replace(/\/$/, '')}/rest/v1/daily_readings?select=period,reading_text&system=eq.${system}&sign=eq.${sign}&language=eq.${language}&period=neq.${period}&order=reading_date.desc&limit=6`,
            { headers: getSupabaseServiceHeaders(serviceKey) }
          );
          if (sibRes.ok) {
            const sibRows = (await sibRes.json()) as {
              period?: string;
              reading_text?: string;
            }[];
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

      const ai = await generateWithAi({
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
      });
      if (ai.text) {
        readingText = ai.text;
        provider = ai.provider;
      } else if (ai.errors?.length) {
        diagnostic = ai.errors;
      }
    }

    if (!readingText) {
      res.status(200).json({
        commercialConfigured: false,
        ...(diagnostic.length > 0 ? { diagnostic: diagnostic.join(', ') } : {}),
      });
      return;
    }

    // Store in Supabase cache so all users of this sign+system+period+language+day share 1 generation
    if (supabaseUrl && serviceKey) {
      await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/daily_readings`, {
        method: 'POST',
        headers: getSupabaseServiceHeaders(serviceKey, {
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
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
      }).catch(() => { });
    }

    res.status(200).json({
      commercialConfigured: true,
      cached: false,
      provider,
      dateLabel,
      readingText,
    });
  } catch (err) {
    res.status(502).json({
      commercialConfigured: true,
      error: err instanceof Error ? err.message : 'Commercial astrology API failed',
    });
  }
}
