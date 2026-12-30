import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';
import { OriginalMemeTemplate } from '../utils/originalMemes';

const COMIC_CACHE_PREFIX = 'astrodrop_daily_comic_v1:';
const DEVICE_SEED_KEY = 'astrodrop_comic_device_seed_v1';

async function getDeviceSeed(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_SEED_KEY);
    if (existing) return existing;
    const created = `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    await AsyncStorage.setItem(DEVICE_SEED_KEY, created);
    return created;
  } catch {
    return 'guest';
  }
}

function pickIndex(seed: string, length: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return length > 0 ? h % length : 0;
}

function getDailyComicEndpoint(): string | null {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseUrl) return null;
  return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/daily-memes`;
}

/**
 * Fetches today's 3 shared AI-written AstroDrop comic scripts for this sign
 * (cached per sign+day in Supabase so 12 calls/day serve 100k+ users), then picks
 * a variant based on userId/deviceSeed so different users of the same sign get
 * different fresh comics, moods, hand poses, and leg movements!
 */
export async function fetchDailyAiComic(params: {
  signId: string;
  dateIso: string;
  userId?: string | null;
}): Promise<OriginalMemeTemplate | null> {
  const sign = params.signId.trim().toLowerCase();
  const seed = params.userId?.trim() || (await getDeviceSeed());
  const cacheKey = `${COMIC_CACHE_PREFIX}${sign}:${params.dateIso}`;

  let pool: OriginalMemeTemplate[] = [];
  try {
    const raw = await AsyncStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        pool = parsed as OriginalMemeTemplate[];
      }
    }
  } catch {
    // Proceed to network fetch
  }

  if (pool.length === 0) {
    const endpoint = getDailyComicEndpoint();
    if (!endpoint) return null;
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
      if (anonKey) headers.apikey = anonKey;

      const res = await fetchWithTimeout(
        `${endpoint}?sign=${encodeURIComponent(sign)}`,
        { headers },
        6500,
        'Daily comic timed out'
      );
      if (!res.ok) return null;
      const json = (await res.json()) as { comics?: OriginalMemeTemplate[] };
      if (Array.isArray(json.comics) && json.comics.length > 0) {
        pool = json.comics;
        await AsyncStorage.setItem(cacheKey, JSON.stringify(pool)).catch(() => {});
      }
    } catch {
      return null;
    }
  }

  if (pool.length === 0) return null;
  const idx = pickIndex(`${seed}:${sign}:${params.dateIso}`, pool.length);
  return pool[idx] ?? null;
}
