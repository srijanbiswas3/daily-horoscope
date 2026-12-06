// Vercel Serverless Function: Gen-Z Horoscope Interpreter & "Ask the Stars" Q&A
// Runs on Vercel Node/Web runtime so AI API keys stay strictly on the server.

interface RequestBody {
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
  provider?: 'groq' | 'gemini';
  vibeCheck?: string;
  pun?: string;
  receipts?: string;
  love?: string;
  career?: string;
  money?: string;
  wellness?: string;
  nextMove?: string;
  answer?: string;
  error?: string;
}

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

function buildSystemPrompt(): string {
  return [
    'You are an astrology-savvy, witty bestie and cosmic translator.',
    'Rewrite/answer using ONLY the real astrological & numerology facts provided in the prompt plus the live horoscope text.',
    'STRICT GUARDRAILS: Never invent planetary transits, degrees, or medical/legal/financial advice. Never make fatalistic claims. Never label or refer to yourself or the style as "Gen-Z" or any generational label.',
    'Style rules: Speak naturally in a sharp, modern, conversational, relatable voice that feels effortless and witty, include ONE clever cosmic pun, and provide "receipts" (convincing real evidence tying their Name, Birthday, Birth Time if provided, Sun Sign, Element, Ruling Planet, Life Path, Name Destiny, and the live reading together).',
    'Return ONLY valid JSON with keys: vibeCheck (string, 2 sentences), pun (string, 1 punchy pun), receipts (string, 2 sentences citing real evidence), love (string, 1-2 sentences), career (string, 1-2 sentences), money (string, 1-2 sentences), wellness (string, 1-2 sentences), nextMove (string, 1 concrete action), answer (string, direct witty answer if a question was asked, else empty string).',
  ].join(' ');
}

function buildUserPrompt(body: RequestBody): string {
  return JSON.stringify({
    user: {
      name: body.name ?? 'Friend',
      bday: body.bday ?? body.dob ?? '',
      time: body.time ?? body.birthTime ?? '',
      birthPlace: body.birthPlace ?? '',
      sign: body.sign ?? '',
      element: body.element ?? '',
      rulingPlanet: body.rulingPlanet ?? '',
      quality: body.quality ?? '',
      lifePathNumber: body.lifePath ?? null,
      nameDestinyNumber: body.destinyNumber ?? null,
    },
    period: body.period ?? 'daily',
    natalPlacements: body.natalSummary ?? '',
    activeTransitsToday: body.activeTransits ?? [],
    liveHoroscopeText: body.liveHoroscopeText ?? '',
    userQuestion: body.question ?? '',
  });
}

async function callGroq(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq API error (${response.status})`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq returned empty content');
  }
  return content;
}

async function callGemini(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API error (${response.status})`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) {
    throw new Error('Gemini returned empty content');
  }
  return content;
}

export default async function handler(req: ReqLike, res: ResLike) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ aiConfigured: false, error: 'Method not allowed' });
    return;
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!groqKey && !geminiKey) {
    const payload: AiHoroscopeResponse = { aiConfigured: false };
    res.status(200).json(payload);
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {}) as RequestBody;
  if (!body.sign || !body.liveHoroscopeText) {
    res.status(400).json({ aiConfigured: true, error: 'Missing sign or liveHoroscopeText' });
    return;
  }

  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(body);

  try {
    const rawJson = groqKey
      ? await callGroq(groqKey, systemPrompt, userPrompt)
      : await callGemini(geminiKey!, systemPrompt, userPrompt);

    const parsed = JSON.parse(rawJson) as Omit<AiHoroscopeResponse, 'aiConfigured' | 'provider'>;
    res.status(200).json({
      aiConfigured: true,
      provider: groqKey ? 'groq' : 'gemini',
      ...parsed,
    });
  } catch (err) {
    res.status(502).json({
      aiConfigured: true,
      error: err instanceof Error ? err.message : 'AI service unavailable',
    });
  }
}
