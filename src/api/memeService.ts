import AsyncStorage from '@react-native-async-storage/async-storage';
import { toLocalIsoDate } from '../utils/date';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';
import { isSafeMemePost } from '../utils/memeSafety';

export interface AstrologyMeme {
  postLink: string;
  subreddit: string;
  title: string;
  url: string;
  author: string;
  ups: number;
  matchesSign: boolean;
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

interface MemeApiResponse {
  memes?: RawMeme[];
}

const IMAGE_URL_RE = /^https:\/\/.+\.(jpg|jpeg|png|webp)(\?.*)?$/i;
const MEME_API_BASE = 'https://meme-api.com/gimme';
const DAILY_MEME_KEY_PREFIX = 'astrodrop_daily_meme_v1:';
const SEEN_MEMES_KEY_PREFIX = 'astrodrop_seen_memes_v1:';
const SEEN_TITLES_KEY_PREFIX = 'astrodrop_seen_meme_titles_v1:';
const SEEN_LINKS_KEY_PREFIX = 'astrodrop_seen_meme_links_v1:';
const GLOBAL_SEEN_URLS_KEY = 'astrodrop_seen_memes_global_urls_v1';
const GLOBAL_SEEN_TITLES_KEY = 'astrodrop_seen_memes_global_titles_v1';
const MAX_SEEN_URLS = 500;
const MAX_COMPAT_SEEN = 300;

function normalizeMemeUrl(url: string): string {
  return url.trim().split('?')[0].toLowerCase();
}

function normalizeMemeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function getYesterdayIso(): string {
  const now = new Date();
  return toLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export async function hideAstrologyMeme(signId: string, memeUrl: string): Promise<void> {
  const userSignId = signId.toLowerCase();
  const todayIso = toLocalIsoDate(new Date());
  const dailyKey = `${DAILY_MEME_KEY_PREFIX}${userSignId}:${todayIso}`;
  const seenKey = `${SEEN_MEMES_KEY_PREFIX}${userSignId}`;

  let seenUrls: string[] = [];
  try {
    const rawSeen = await AsyncStorage.getItem(seenKey);
    const parsed = rawSeen ? (JSON.parse(rawSeen) as unknown) : [];
    if (Array.isArray(parsed)) {
      seenUrls = parsed.filter((u): u is string => typeof u === 'string');
    }
  } catch {
    seenUrls = [];
  }
  const nextSeen = [...seenUrls.filter((u) => u !== memeUrl), memeUrl].slice(-MAX_SEEN_URLS);
  await Promise.all([
    AsyncStorage.removeItem(dailyKey).catch(() => {}),
    AsyncStorage.setItem(seenKey, JSON.stringify(nextSeen)).catch(() => {}),
  ]);
}

const ALL_SIGN_NAMES = [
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
] as const;

const SIGN_SUBREDDITS: Partial<Record<string, string>> = {
  taurus: 'taurusmemes',
  leo: 'leomemes',
  capricorn: 'capricornmemes',
  aquarius: 'aquariusmemes',
};

const SIGN_EMOJIS: Record<string, string> = {
  aries: '♈',
  taurus: '♉',
  gemini: '♊',
  cancer: '♋',
  leo: '♌',
  virgo: '♍',
  libra: '♎',
  scorpio: '♏',
  sagittarius: '♐',
  capricorn: '♑',
  aquarius: '♒',
  pisces: '♓',
};

// Avoid false positives on everyday English words like "cancer" (medical) or "leo"/"virgo" substrings.
function textMentionsSign(text: string, signId: string): boolean {
  const lower = text.toLowerCase();
  const re = new RegExp(`\\b${signId}\\b`, 'i');
  if (re.test(lower)) return true;
  const emoji = SIGN_EMOJIS[signId];
  return Boolean(emoji && text.includes(emoji));
}

function isConflictingOtherSignMeme(meme: RawMeme, userSignId: string): boolean {
  const sub = (meme.subreddit ?? '').toLowerCase();
  // Reject posts coming directly from a different sign's dedicated subreddit.
  for (const [signId, signSub] of Object.entries(SIGN_SUBREDDITS)) {
    if (signSub && sub === signSub && signId !== userSignId) {
      return true;
    }
  }

  const title = meme.title ?? '';
  if (textMentionsSign(title, userSignId)) {
    // If the user's own sign is included (e.g., "Gemini and Aries"), keep it!
    return false;
  }

  for (const other of ALL_SIGN_NAMES) {
    if (other !== userSignId && textMentionsSign(title, other)) {
      return true;
    }
  }

  return false;
}

const GENERAL_ASTROLOGY_RE =
  /\b(astrolog\w*|horoscope\w*|zodiac|birth\s*chart|natal|chart|retrograde|mercury|venus|mars|jupiter|saturn|pluto|uranus|neptune|moon|full\s*moon|new\s*moon|sun|rising|ascendant|placement\w*|transit\w*|house|planet\w*|universe|cosmic|stars|eclipse|rashi|karma|signs?)\b/i;

function isGeneralAstrologyMeme(meme: RawMeme): boolean {
  return GENERAL_ASTROLOGY_RE.test(meme.title ?? '');
}

function scoreMemeForUser(
  meme: RawMeme,
  userSignId: string,
  rulingPlanet?: string
): { directSign: boolean; matchesSign: boolean; score: number } {
  const signSub = SIGN_SUBREDDITS[userSignId];
  const fromOwnSub = Boolean(signSub && meme.subreddit?.toLowerCase() === signSub);
  const titleMentionsOwnSign = textMentionsSign(meme.title ?? '', userSignId);
  const titleMentionsPlanet = Boolean(
    rulingPlanet && (meme.title ?? '').toLowerCase().includes(rulingPlanet.toLowerCase())
  );

  const directSign = fromOwnSub || titleMentionsOwnSign;
  const matchesSign = directSign || titleMentionsPlanet;
  const score = fromOwnSub ? 3 : titleMentionsOwnSign ? 2 : titleMentionsPlanet ? 1 : 0;
  return { directSign, matchesSign, score };
}

function getSharedMemeProxyEndpoint(subreddit: string, count: number): string | null {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseUrl) return null;
  return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/daily-memes?sub=${encodeURIComponent(subreddit.toLowerCase())}&count=${count}`;
}

async function fetchSubredditMemes(subreddit: string, count: number): Promise<RawMeme[]> {
  // 1. Prefer shared Supabase cache Edge Function (1 fetch per subreddit/day serves all users)
  const proxyUrl = getSharedMemeProxyEndpoint(subreddit, count);
  if (proxyUrl) {
    try {
      const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (anonKey) headers.apikey = anonKey;
      const res = await fetchWithTimeout(
        proxyUrl,
        { headers },
        6000,
        `Cached meme feed (${subreddit}) timed out`
      );
      if (res.ok) {
        const json = (await res.json()) as MemeApiResponse;
        if (Array.isArray(json.memes) && json.memes.length > 0) {
          return json.memes;
        }
      }
    } catch {
      // Fallback gracefully to direct feed below
    }
  }

  // 2. Fallback to direct meme-api.com if shared cache is unavailable
  try {
    const res = await fetchWithTimeout(
      `${MEME_API_BASE}/${encodeURIComponent(subreddit)}/${count}`,
      { headers: { Accept: 'application/json' } },
      8000,
      `Meme feed (${subreddit}) timed out`
    );
    if (!res.ok) return [];
    const json = (await res.json()) as MemeApiResponse;
    return Array.isArray(json.memes) ? json.memes : [];
  } catch {
    return [];
  }
}

export async function getDailyAstrologyMeme(params: {
  signId: string;
  signName: string;
  rulingPlanet?: string;
  forceRefresh?: boolean;
}): Promise<AstrologyMeme | null> {
  const userSignId = params.signId.toLowerCase();
  const todayIso = toLocalIsoDate(new Date());
  const yesterdayIso = getYesterdayIso();
  const dailyKey = `${DAILY_MEME_KEY_PREFIX}${userSignId}:${todayIso}`;
  const yesterdayKey = `${DAILY_MEME_KEY_PREFIX}${userSignId}:${yesterdayIso}`;
  const seenKey = `${SEEN_MEMES_KEY_PREFIX}${userSignId}`;
  const seenTitlesKey = `${SEEN_TITLES_KEY_PREFIX}${userSignId}`;
  const seenLinksKey = `${SEEN_LINKS_KEY_PREFIX}${userSignId}`;

  // Load yesterday's meme so today's pick never repeats it (by URL, postLink, or title).
  let yesterdayMeme: AstrologyMeme | null = null;
  try {
    const rawYesterday = await AsyncStorage.getItem(yesterdayKey);
    if (rawYesterday) {
      yesterdayMeme = JSON.parse(rawYesterday) as AstrologyMeme;
    }
  } catch {
    yesterdayMeme = null;
  }

  const matchesYesterday = (m: AstrologyMeme): boolean => {
    if (!yesterdayMeme) return false;
    if (normalizeMemeUrl(m.url) === normalizeMemeUrl(yesterdayMeme.url)) return true;
    if (m.postLink && yesterdayMeme.postLink && m.postLink === yesterdayMeme.postLink) return true;
    const tA = normalizeMemeTitle(m.title);
    const tB = normalizeMemeTitle(yesterdayMeme.title);
    return Boolean(tA && tB && tA === tB);
  };

  // 1. Always show the exact same 1 meme for the whole day (unless retrying or stale repeat of yesterday).
  if (!params.forceRefresh) {
    try {
      const saved = await AsyncStorage.getItem(dailyKey);
      if (saved) {
        const parsed = JSON.parse(saved) as AstrologyMeme;
        if (
          parsed &&
          parsed.url &&
          parsed.title &&
          isSafeMemePost({ title: parsed.title, subreddit: parsed.subreddit }) &&
          !matchesYesterday(parsed)
        ) {
          return parsed;
        }
      }
    } catch {
      // Ignore corrupt cache and fetch fresh
    }
  }

  let seenUrls: string[] = [];
  let seenTitles: string[] = [];
  let seenLinks: string[] = [];
  let globalSeenUrls: string[] = [];
  let globalSeenTitles: string[] = [];
  try {
    const [rawSeen, rawTitles, rawLinks, rawGlobalUrls, rawGlobalTitles] = await Promise.all([
      AsyncStorage.getItem(seenKey),
      AsyncStorage.getItem(seenTitlesKey),
      AsyncStorage.getItem(seenLinksKey),
      AsyncStorage.getItem(GLOBAL_SEEN_URLS_KEY),
      AsyncStorage.getItem(GLOBAL_SEEN_TITLES_KEY),
    ]);
    const toStrArr = (raw: string | null): string[] => {
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    };
    seenUrls = toStrArr(rawSeen);
    seenTitles = toStrArr(rawTitles);
    seenLinks = toStrArr(rawLinks);
    globalSeenUrls = toStrArr(rawGlobalUrls);
    globalSeenTitles = toStrArr(rawGlobalTitles);
  } catch {
    seenUrls = [];
    seenTitles = [];
    seenLinks = [];
    globalSeenUrls = [];
    globalSeenTitles = [];
  }
  const seenUrlSet = new Set([...seenUrls, ...globalSeenUrls].map(normalizeMemeUrl));
  const seenTitleSet = new Set([...seenTitles, ...globalSeenTitles].map(normalizeMemeTitle));
  const seenLinkSet = new Set(seenLinks.map(normalizeMemeUrl));

  const signSub = SIGN_SUBREDDITS[userSignId];
  const jobs: Promise<RawMeme[]>[] = [
    fetchSubredditMemes('zodiacmemes', 50),
    fetchSubredditMemes('astrologymemes', 50),
    fetchSubredditMemes('horoscopememes', 30),
  ];
  if (signSub) {
    jobs.unshift(fetchSubredditMemes(signSub, 30));
  }

  const settled = await Promise.all(jobs);
  const raw = settled.flat();
  if (raw.length === 0) {
    throw new Error('No memes returned from feed');
  }

  const uniqueUrls = new Set<string>();
  const uniqueTitles = new Set<string>();
  const signAndGeneralCandidates: Array<{ meme: AstrologyMeme; priority: number }> = [];
  const fallbackCandidates: Array<{ meme: AstrologyMeme; priority: number }> = [];

  for (const item of raw) {
    if (!item || !isSafeMemePost(item)) continue;
    const url = item.url?.trim() ?? '';
    const title = item.title?.trim() ?? '';
    const normUrl = normalizeMemeUrl(url);
    const normTitle = normalizeMemeTitle(title);
    if (!url || !title || !IMAGE_URL_RE.test(url)) continue;
    if (uniqueUrls.has(normUrl) || (normTitle && uniqueTitles.has(normTitle))) continue;
    if (isConflictingOtherSignMeme(item, userSignId)) continue;
    uniqueUrls.add(normUrl);
    if (normTitle) uniqueTitles.add(normTitle);

    const { matchesSign, score } = scoreMemeForUser(
      item,
      userSignId,
      params.rulingPlanet
    );
    const entry = {
      priority: score,
      meme: {
        postLink: item.postLink?.trim() || url,
        subreddit: item.subreddit?.trim() || 'astrologymemes',
        title,
        url,
        author: item.author?.trim() || 'reddit',
        ups: typeof item.ups === 'number' ? item.ups : 0,
        matchesSign,
      },
    };
    if (matchesSign || isGeneralAstrologyMeme(item)) {
      signAndGeneralCandidates.push(entry);
    } else {
      fallbackCandidates.push(entry);
    }
  }

  const pool =
    signAndGeneralCandidates.length > 0
      ? signAndGeneralCandidates
      : fallbackCandidates;

  if (pool.length === 0) {
    return null;
  }

  // Strongly exclude yesterday's meme when any alternative exists.
  const withoutYesterday = pool.filter((c) => !matchesYesterday(c.meme));
  const candidates = withoutYesterday.length > 0 ? withoutYesterday : pool;

  const isUnseen = (m: AstrologyMeme) =>
    !seenUrlSet.has(normalizeMemeUrl(m.url)) &&
    !seenTitleSet.has(normalizeMemeTitle(m.title)) &&
    !(m.postLink && seenLinkSet.has(normalizeMemeUrl(m.postLink)));

  // Prefer unseen memes first, then sign/planet match, then upvotes.
  candidates.sort((a, b) => {
    const aUnseen = isUnseen(a.meme) ? 1 : 0;
    const bUnseen = isUnseen(b.meme) ? 1 : 0;
    if (aUnseen !== bUnseen) return bUnseen - aUnseen;
    if (a.priority !== b.priority) return b.priority - a.priority;
    return b.meme.ups - a.meme.ups;
  });

  // Rotate deterministically by date across top unseen candidates so every day feels fresh.
  const unseenCount = candidates.filter((c) => isUnseen(c.meme)).length;
  const pickPoolSize =
    unseenCount > 1 ? Math.min(12, unseenCount) : Math.min(12, candidates.length);
  const pickIdx = hashSeed(`${userSignId}:${todayIso}`) % Math.max(1, pickPoolSize);
  const picked = candidates[pickIdx].meme;

  // Save today's single meme & remember URL, postLink, title (per-sign + global across Vedic/Western).
  const normPickedUrl = normalizeMemeUrl(picked.url);
  const normPickedTitle = normalizeMemeTitle(picked.title);
  const normPickedLink = picked.postLink ? normalizeMemeUrl(picked.postLink) : '';
  const appendUnique = (arr: string[], item: string, normFn: (s: string) => string) => {
    if (!item) return arr;
    const key = normFn(item);
    return [...arr.filter((x) => normFn(x) !== key), item].slice(-MAX_SEEN_URLS);
  };

  const nextSeenUrls = appendUnique(seenUrls, picked.url, normalizeMemeUrl);
  const nextSeenTitles = appendUnique(seenTitles, normPickedTitle, normalizeMemeTitle);
  const nextSeenLinks = appendUnique(seenLinks, normPickedLink, normalizeMemeUrl);
  const nextGlobalUrls = appendUnique(globalSeenUrls, normPickedUrl, normalizeMemeUrl);
  const nextGlobalTitles = appendUnique(globalSeenTitles, normPickedTitle, normalizeMemeTitle);

  await Promise.all([
    AsyncStorage.setItem(dailyKey, JSON.stringify(picked)).catch(() => {}),
    AsyncStorage.setItem(seenKey, JSON.stringify(nextSeenUrls)).catch(() => {}),
    AsyncStorage.setItem(seenTitlesKey, JSON.stringify(nextSeenTitles)).catch(() => {}),
    AsyncStorage.setItem(seenLinksKey, JSON.stringify(nextSeenLinks)).catch(() => {}),
    AsyncStorage.setItem(GLOBAL_SEEN_URLS_KEY, JSON.stringify(nextGlobalUrls)).catch(() => {}),
    AsyncStorage.setItem(GLOBAL_SEEN_TITLES_KEY, JSON.stringify(nextGlobalTitles)).catch(() => {}),
  ]);

  return picked;
}

export type CompatibilityMemeCategory =
  | 'love'
  | 'marriage'
  | 'work'
  | 'friendship'
  | 'family';

const COMPAT_MEME_SUBREDDITS: Record<CompatibilityMemeCategory, readonly string[]> = {
  love: ['RelationshipMemes', 'datingmemes', 'astrologymemes'],
  marriage: ['MarriageMemes', 'RelationshipMemes'],
  work: ['workmemes', 'CorporateMemes'],
  friendship: ['friendsmemes', 'wholesomememes'],
  family: ['siblingmemes', 'wholesomememes'],
};

const COMPAT_MEME_CACHE_PREFIX = 'astrodrop_compat_meme_v1:';
const COMPAT_SEEN_PREFIX = 'astrodrop_compat_seen_v1:';
const COMPAT_SEEN_TITLES_PREFIX = 'astrodrop_compat_seen_titles_v1:';

export async function getCompatibilityMeme(params: {
  category: CompatibilityMemeCategory;
  pairKey: string;
  forceRefresh?: boolean;
}): Promise<AstrologyMeme | null> {
  const { category, pairKey, forceRefresh = false } = params;
  const todayIso = toLocalIsoDate(new Date());
  const cacheKey = `${COMPAT_MEME_CACHE_PREFIX}${category}:${pairKey}:${todayIso}`;
  const seenKey = `${COMPAT_SEEN_PREFIX}${category}`;
  const seenTitlesKey = `${COMPAT_SEEN_TITLES_PREFIX}${category}`;

  if (!forceRefresh) {
    try {
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as AstrologyMeme;
        if (
          parsed?.url &&
          IMAGE_URL_RE.test(parsed.url) &&
          isSafeMemePost({ title: parsed.title, subreddit: parsed.subreddit })
        ) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupt cache
    }
  }

  let seenUrls: string[] = [];
  let seenTitles: string[] = [];
  try {
    const [rawSeen, rawTitles] = await Promise.all([
      AsyncStorage.getItem(seenKey),
      AsyncStorage.getItem(seenTitlesKey),
    ]);
    const parsedUrls = rawSeen ? (JSON.parse(rawSeen) as unknown) : [];
    const parsedTitles = rawTitles ? (JSON.parse(rawTitles) as unknown) : [];
    if (Array.isArray(parsedUrls)) {
      seenUrls = parsedUrls.filter((u): u is string => typeof u === 'string');
    }
    if (Array.isArray(parsedTitles)) {
      seenTitles = parsedTitles.filter((t): t is string => typeof t === 'string');
    }
  } catch {
    seenUrls = [];
    seenTitles = [];
  }
  const seenUrlSet = new Set(seenUrls.map(normalizeMemeUrl));
  const seenTitleSet = new Set(seenTitles.map(normalizeMemeTitle));

  const subs = COMPAT_MEME_SUBREDDITS[category] ?? COMPAT_MEME_SUBREDDITS.love;
  const batches = await Promise.all(subs.map((sub) => fetchSubredditMemes(sub, 15)));
  const pool = batches.flat();

  const seenBatchUrls = new Set<string>();
  const seenBatchTitles = new Set<string>();
  const candidates: AstrologyMeme[] = [];

  for (const item of pool) {
    if (!item || !isSafeMemePost(item)) continue;
    const url = item.url?.trim() ?? '';
    const title = item.title?.trim() ?? '';
    const normUrl = normalizeMemeUrl(url);
    const normTitle = normalizeMemeTitle(title);
    if (!url || !title || !IMAGE_URL_RE.test(url)) continue;
    if (seenBatchUrls.has(normUrl) || (normTitle && seenBatchTitles.has(normTitle))) continue;
    seenBatchUrls.add(normUrl);
    if (normTitle) seenBatchTitles.add(normTitle);
    candidates.push({
      postLink: item.postLink?.trim() || url,
      subreddit: item.subreddit?.trim() || subs[0],
      title,
      url,
      author: item.author?.trim() || 'reddit',
      ups: typeof item.ups === 'number' ? item.ups : 0,
      matchesSign: true,
    });
  }

  if (candidates.length === 0) return null;

  const unseen = candidates.filter(
    (c) =>
      !seenUrlSet.has(normalizeMemeUrl(c.url)) &&
      !seenTitleSet.has(normalizeMemeTitle(c.title))
  );
  const shortlist = unseen.length > 0 ? unseen : candidates;
  shortlist.sort((a, b) => b.ups - a.ups);
  const pickIdx =
    forceRefresh && shortlist.length > 1
      ? Math.floor(Math.random() * Math.min(20, shortlist.length))
      : hashSeed(`${category}:${pairKey}:${todayIso}`) % Math.min(8, shortlist.length);
  const picked = shortlist[pickIdx];

  const normPickedUrl = normalizeMemeUrl(picked.url);
  const normPickedTitle = normalizeMemeTitle(picked.title);
  const nextSeen = [
    ...seenUrls.filter((u) => normalizeMemeUrl(u) !== normPickedUrl),
    picked.url,
  ].slice(-MAX_COMPAT_SEEN);
  const nextSeenTitles = normPickedTitle
    ? [
        ...seenTitles.filter((t) => normalizeMemeTitle(t) !== normPickedTitle),
        normPickedTitle,
      ].slice(-MAX_COMPAT_SEEN)
    : seenTitles;
  await Promise.all([
    AsyncStorage.setItem(cacheKey, JSON.stringify(picked)).catch(() => {}),
    AsyncStorage.setItem(seenKey, JSON.stringify(nextSeen)).catch(() => {}),
    AsyncStorage.setItem(seenTitlesKey, JSON.stringify(nextSeenTitles)).catch(() => {}),
  ]);

  return picked;
}
