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

function resolveReadingDate(dayParam?: string): string {
  const now = new Date();
  if (dayParam === 'yesterday') {
    now.setUTCDate(now.getUTCDate() - 1);
  } else if (dayParam === 'tomorrow') {
    now.setUTCDate(now.getUTCDate() + 1);
  }
  return now.toISOString().slice(0, 10);
}

async function generateWithAi(params: {
  sign: string;
  system: 'vedic' | 'western';
  period: 'daily' | 'weekly' | 'monthly';
  readingDate: string;
  language: string;
  groqKey?: string;
  geminiKey?: string;
  openaiKey?: string;
}): Promise<{ text: string; provider: string; errors?: string[] }> {
  const errors: string[] = [];
  const systemTone =
    params.system === 'vedic'
      ? 'Vedic (Sidereal Lahiri / Jyotish) perspective referencing Rashi energy, karma, and mindful timing'
      : 'Western (Tropical) astrology perspective referencing Sun/planetary transits, mindset, and relationships';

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
      : 'Write the response in English.';

  const periodStructure =
    params.period === 'weekly'
      ? 'Structure as a weekly arc: state the core theme of the week, mention a mid-week turning point, and close with a practical weekend tip.'
      : params.period === 'monthly'
      ? 'Structure as a monthly outlook: cover the big-picture month shift, one growth opportunity (career/relationships), and one pacing/caution reminder. Never sound like a daily note.'
      : 'Structure as today-only guidance: state today’s vibe, then give one concrete 30-second action or timing tip for today.';

  const prompt = `Write a concise, engaging ${params.period} horoscope for ${params.sign.toUpperCase()} for ${params.readingDate} using a ${systemTone}. ${periodStructure} ${langRule} STRICT GUARDRAILS: No medical, legal, financial, death, or fear-based predictions. Keep it 3-4 sentences (55-85 words), grounded, relatable, modern, and practical. No markdown, no bullet points, no hashtags.`;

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
        temperature: 0.75,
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
          generationConfig: { temperature: 0.75, maxOutputTokens: 1600 },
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
  res.setHeader('Cache-Control', 'public, max-age=300');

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
  const readingDate = resolveReadingDate(req.query?.day);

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
            dateLabel: readingDate,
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
      const ai = await generateWithAi({
        sign,
        system,
        period,
        readingDate,
        language,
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
      }).catch(() => {});
    }

    res.status(200).json({
      commercialConfigured: true,
      cached: false,
      provider,
      dateLabel: readingDate,
      readingText,
    });
  } catch (err) {
    res.status(502).json({
      commercialConfigured: true,
      error: err instanceof Error ? err.message : 'Commercial astrology API failed',
    });
  }
}
