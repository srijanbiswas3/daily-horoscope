#!/usr/bin/env node
/**
 * AstroDrop 365-Day Meme Library Seeder (Zero Daily Runtime LLM Cost!)
 *
 * Generates 365 DISTINCT, internet-inspired, PG-13 AstroDrop Originals comics
 * for every zodiac sign (12 × 365 = 4,380) + 365 general astrology memes
 * (Saint Astrologer "2027 is your year!", Mercury Retrograde, Big Three, etc.)
 * and upserts them directly into Supabase `public.daily_memes`.
 *
 * Usage (PowerShell):
 *   $env:GROQ_API_KEY="gsk_..."
 *   $env:SUPABASE_URL="https://qdilwjajdlftisozbdpg.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="eyJ..."   # or sb_secret_...
 *   node scripts/seed-365-memes.mjs --year=2027 --days=365
 *
 * Options:
 *   --year=2027                 Calendar year to populate (default: 2027)
 *   --days=365                  Number of days to populate (1..365)
 *   --signs=aries,general       Subset of signs (default: all 12 + general)
 *   --batch=25                  Comics per LLM request (default: 25)
 *   --model=openai/gpt-oss-120b Groq model (or set GEMINI_API_KEY for Gemini fallback)
 *   --dry-run                   Generate & validate without writing to Supabase
 */

import fs from 'node:fs';
import path from 'node:path';

const ALL_TARGETS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
  'general',
];

const SIGN_RULER = {
  aries: 'mars', taurus: 'venus', gemini: 'mercury', cancer: 'moon',
  leo: 'sun', virgo: 'mercury', libra: 'venus', scorpio: 'mars',
  sagittarius: 'jupiter', capricorn: 'saturn', aquarius: 'saturn', pisces: 'jupiter',
};

const SIGN_GLYPH = {
  aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋',
  leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏',
  sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓',
};

const TROPES = {
  aries: 'impatience, microwave at 0:01, ignoring GPS, zero-to-100 energy, competitive games, texting back fast, starting 5 projects at once, coffee rush',
  taurus: 'cancelled plans joy, guarding fries/snacks, stubborn comfort, cozy blankets, luxury treats, refusing to leave bed, slow mornings, aesthetic candles',
  gemini: '14-bubble essay texts, 50 browser tabs, 3 AM deep-dives, two personalities in different group chats, unfinished hobbies, fast talking, memes as replies',
  cancer: 'digital detective checking old likes, mood rollercoasters, crying at ads, "nothing is wrong" while tearing up, cooking soup for friends, nostalgia',
  leo: 'main character energy, car window hair check, needing applause for basics, dramatic rainy-window stares, dressing up for errands, selfie lighting',
  virgo: 'stress-cleaning at 2 AM, decoding "Sure." vs "Sure!", fixing spreadsheets uninvited, scheduling rest, spotting crooked frames, perfectionism',
  libra: '45-minute restaurant menu panic, rewriting a 4-word text 10 times, diplomacy, regretting the food order, people-pleasing, aesthetic balance',
  scorpio: 'FBI interrogation vibes for simple questions, keeping receipts from 2019, vault-level secrecy, side-eye aura checks, silent loyalty, staring calmly',
  sagittarius: 'booking spontaneous flights, brutal honesty with zero filter, dodging routine, turning errands into stand-up stories, escaping deep emotions',
  capricorn: 'spreadsheets for fun, stressing while "relaxing" on holiday, doing the whole group project early, KPI mindset, dry sarcasm, quiet overachieving',
  aquarius: 'replying to group chats 6 weeks later with random documentaries, robotic comfort attempts, anti-trend contrarian, 4 AM alien thoughts, detached wit',
  pisces: 'music-video daydreaming on buses, absorbing stranger vibes, crying at wholesome videos, losing keys emotionally, alternate universes, vibe-based excuses',
  general: 'saint astrologer telling every sign "2027 is YOUR year!", Mercury retrograde blaming Wi-Fi & ex texts, Big Three interrogation on first dates, natal chart excuses to dodge accountability, Saturn return panic, astrologer vs skeptic, full moon insomnia, horoscopes translating "huge growth" = "universe humbling you", burning sage over a toaster, checking daily horoscope at 2 AM',
};

const VALID_PLANETS = new Set([
  'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter',
  'saturn', 'rahu', 'ketu', 'uranus', 'neptune', 'pluto', 'me', 'astrologer',
]);
const VALID_MOODS = new Set([
  'happy', 'angry', 'sad', 'sarcastic', 'smug', 'panic',
  'deadpan', 'shocked', 'sleepy', 'plotting', 'love', 'cool', 'tired',
]);
const VALID_POSES = new Set([
  'wave', 'shrug', 'point', 'facepalm', 'armsUp', 'sip', 'typing', 'crossed', 'chill',
]);
const VALID_LEGS = new Set([
  'stand', 'walk', 'run', 'jump', 'kick', 'lean', 'sit',
]);
const PALETTES = ['violet', 'gold', 'teal', 'rose', 'indigo'];

function parseArgs(argv) {
  const out = { year: 2027, days: 365, batch: 25, dryRun: false, signs: ALL_TARGETS };
  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg.startsWith('--year=')) out.year = Number(arg.split('=')[1]) || 2027;
    else if (arg.startsWith('--days=')) out.days = Math.min(365, Math.max(1, Number(arg.split('=')[1]) || 365));
    else if (arg.startsWith('--batch=')) out.batch = Math.min(30, Math.max(5, Number(arg.split('=')[1]) || 25));
    else if (arg.startsWith('--signs=')) {
      const list = arg.split('=')[1].split(',').map((s) => s.trim().toLowerCase()).filter((s) => ALL_TARGETS.includes(s));
      if (list.length > 0) out.signs = list;
    }
  }
  return out;
}

function isoDateForDay(year, dayIndex) {
  const d = new Date(Date.UTC(year, 0, 1 + dayIndex));
  return d.toISOString().slice(0, 10);
}

function normalizeText(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function sanitizeBatch(rawList, target, startIdx, year, seenSet) {
  const isGeneral = target === 'general';
  const ruler = SIGN_RULER[target] ?? 'sun';
  const glyph = SIGN_GLYPH[target] ?? '✦';
  const out = [];

  for (const item of Array.isArray(rawList) ? rawList : []) {
    if (!item || typeof item !== 'object') continue;
    const setup = typeof item.setup === 'string' ? item.setup.trim().slice(0, 88) : '';
    const punchline = typeof item.punchline === 'string' ? item.punchline.trim().slice(0, 96) : '';
    if (!setup || !punchline) continue;

    const dedupeKey = `${normalizeText(setup)}|${normalizeText(punchline)}`;
    if (seenSet.has(dedupeKey)) continue;
    seenSet.add(dedupeKey);

    const idx = startIdx + out.length;
    const format = item.format || (isGeneral ? 'astrologer_vs_me' : idx % 3 === 0 ? 'me_vs_sign' : idx % 3 === 1 ? 'pov' : 'planet_duo');
    const layout = format === 'pov' || item.layout === 'pov' ? 'pov' : 'dialogue';
    const clean = (v, set, fb) => (typeof v === 'string' && set.has(v.trim()) ? v.trim() : fb);

    let leftPlanet = ruler;
    let rightPlanet = 'saturn';
    let leftLabel;
    let rightLabel;
    let tag = `${target.toUpperCase()} · ${ruler.toUpperCase()}`;
    let setupSpeaker = 'right';

    if (format === 'astrologer_vs_me' || isGeneral && format !== 'pov') {
      leftPlanet = 'astrologer';
      rightPlanet = 'me';
      leftLabel = '✦ ASTROLOGER';
      rightLabel = 'ME';
      tag = isGeneral ? 'COSMIC MEME · 2027' : `ASTROLOGER vs ${target.toUpperCase()}`;
      setupSpeaker = item.setupSpeaker === 'right' ? 'right' : 'left';
    } else if (format === 'me_vs_sign') {
      leftPlanet = 'me';
      rightPlanet = ruler;
      leftLabel = 'ME';
      rightLabel = `${glyph} ${target.toUpperCase()}`;
      tag = `ME vs ${target.toUpperCase()}`;
      setupSpeaker = 'left';
    } else if (format === 'pov' && isGeneral) {
      leftPlanet = 'astrologer';
      rightPlanet = 'me';
      leftLabel = '✦ ASTROLOGER';
      tag = 'ASTROLOGY POV';
      setupSpeaker = 'left';
    } else {
      const cs = typeof item.coStar === 'string' ? item.coStar.toLowerCase().trim() : 'saturn';
      rightPlanet = VALID_PLANETS.has(cs) && cs !== ruler && cs !== 'me' ? cs : (ruler === 'saturn' ? 'moon' : 'saturn');
    }

    out.push({
      id: `lib:${target}:${year}:${idx}`,
      tag,
      emoji: typeof item.emoji === 'string' && item.emoji.trim().length <= 6 ? item.emoji.trim() : '✨',
      layout,
      setup,
      punchline,
      footer: typeof item.footer === 'string' ? item.footer.trim().slice(0, 38) : 'AstroDrop Originals',
      palette: PALETTES[idx % PALETTES.length],
      leftPlanet,
      rightPlanet,
      ...(leftLabel ? { leftLabel } : {}),
      ...(rightLabel ? { rightLabel } : {}),
      setupSpeaker,
      punchSpeaker: setupSpeaker === 'left' ? 'right' : 'left',
      leftMood: clean(item.leftMood, VALID_MOODS, 'smug'),
      leftPose: clean(item.leftPose, VALID_POSES, 'point'),
      leftLegs: clean(item.leftLegs, VALID_LEGS, 'stand'),
      rightMood: clean(item.rightMood, VALID_MOODS, 'tired'),
      rightPose: clean(item.rightPose, VALID_POSES, 'facepalm'),
      rightLegs: clean(item.rightLegs, VALID_LEGS, 'sit'),
    });
  }
  return out;
}

async function callLlm(prompt, groqKey, geminiKey, groqModel) {
  if (groqKey) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
      body: JSON.stringify({
        model: groqModel,
        temperature: 0.95,
        max_tokens: 3200,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}: ${await res.text()}`);
    const json = await res.json();
    return JSON.parse(json.choices?.[0]?.message?.content ?? '{}');
  }
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.95,
            maxOutputTokens: 3600,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${await res.text()}`);
    const json = await res.json();
    return JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}');
  }
  throw new Error('Set GROQ_API_KEY or GEMINI_API_KEY first.');
}

async function upsertRows(rows, supabaseUrl, serviceKey) {
  const headers = {
    apikey: serviceKey,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };
  if (!serviceKey.startsWith('sb_secret_')) headers.Authorization = `Bearer ${serviceKey}`;
  const res = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/daily_memes`, {
    method: 'POST',
    headers,
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`Supabase upsert HTTP ${res.status}: ${await res.text()}`);
}

async function main() {
  const args = parseArgs(process.argv);
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqModel = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!groqKey && !geminiKey) {
    console.error('Missing GROQ_API_KEY or GEMINI_API_KEY in environment.');
    process.exit(1);
  }
  if (!args.dryRun && (!supabaseUrl || !serviceKey)) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (or pass --dry-run).');
    process.exit(1);
  }

  const checkpointPath = path.join('scripts', `.seed-${args.year}-checkpoint.json`);
  const state = fs.existsSync(checkpointPath)
    ? JSON.parse(fs.readFileSync(checkpointPath, 'utf8'))
    : {};

  for (const target of args.signs) {
    const items = Array.isArray(state[target]) ? state[target] : [];
    const seen = new Set(items.map((m) => `${normalizeText(m.setup)}|${normalizeText(m.punchline)}`));
    const targetCount = args.days;
    const isGeneral = target === 'general';

    console.log(`\n[${target}] Starting at ${items.length}/${targetCount} unique comics...`);
    let attempt = 0;
    while (items.length < targetCount && attempt < 40) {
      attempt += 1;
      const need = Math.min(args.batch, targetCount - items.length);
      const recentSamples = items.slice(-10).map((m) => `- ${m.setup}`).join('\n');
      const prompt = [
        `Write ${need} COMPLETELY UNIQUE, hilarious, relatable PG-13 astrology meme comic scripts for ${isGeneral ? 'GENERAL ASTROLOGY (not specific to one sign)' : target.toUpperCase()} for AstroDrop in ${args.year}.`,
        `Draw fresh inspiration from these real internet meme vibes (write 100% original dialogue, zero copying): ${TROPES[target]}.`,
        `Mix formats: ${isGeneral ? '"astrologer_vs_me" (Saint Astrologer vs normal human ME), "pov" (solo astrologer or human POV)' : '"me_vs_sign" (human ME vs sign), "astrologer_vs_me" (Saint Astrologer giving exaggerated 2027 predictions to the sign), "pov" (solo classic), and "planet_duo" (two planets arguing)'}.`,
        recentSamples ? `Do NOT repeat these recent setups:\n${recentSamples}` : '',
        `Hard limits: setup <= 55 chars, punchline <= 65 chars, footer <= 28 chars. Zero NSFW, hate, medical, or fake-science claims.`,
        `Pick moods from: ${Array.from(VALID_MOODS).join('|')}; poses: ${Array.from(VALID_POSES).join('|')}; legs: ${Array.from(VALID_LEGS).join('|')}.`,
        `Return ONLY valid JSON: { "comics": [ { "format": "...", "emoji": "1 emoji", "setup": "...", "punchline": "...", "footer": "...", "coStar": "saturn", "setupSpeaker": "left"|"right", "leftMood": "...", "leftPose": "...", "leftLegs": "...", "rightMood": "...", "rightPose": "...", "rightLegs": "..." } ] }`,
      ].filter(Boolean).join('\n');

      try {
        const parsed = await callLlm(prompt, groqKey, geminiKey, groqModel);
        const added = sanitizeBatch(parsed.comics, target, items.length, args.year, seen);
        items.push(...added);
        state[target] = items.slice(0, targetCount);
        fs.mkdirSync('scripts', { recursive: true });
        fs.writeFileSync(checkpointPath, JSON.stringify(state));
        console.log(`  [${target}] +${added.length} -> ${state[target].length}/${targetCount}`);
        await new Promise((r) => setTimeout(r, 800));
      } catch (err) {
        console.warn(`  [${target}] batch failed (${err.message}); backing off 4s...`);
        await new Promise((r) => setTimeout(r, 4000));
      }
    }

    if (!args.dryRun && state[target]?.length > 0) {
      const rows = [];
      for (let d = 0; d < Math.min(args.days, state[target].length); d += 1) {
        rows.push({
          meme_date: isoDateForDay(args.year, d),
          subreddit: `comic:${target}`,
          memes: [state[target][d]],
        });
      }
      for (let i = 0; i < rows.length; i += 50) {
        await upsertRows(rows.slice(i, i + 50), supabaseUrl, serviceKey);
      }
      console.log(`  [${target}] Upserted ${rows.length} daily rows into public.daily_memes!`);
    }
  }
  console.log('\nDone!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
