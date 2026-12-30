import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';
import { OriginalMemeTemplate } from '../utils/originalMemes';

const COMIC_CACHE_PREFIX = 'astrodrop_daily_comic_v2:';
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

function getDailyComicEndpoint(): string | null {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseUrl) return null;
  return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/daily-memes`;
}

/**
 * Fetches THIS user's unique daily comic from the 365-comic stock stored in Supabase
 * (`daily_memes` 2027-01-01..2027-12-31). Uses a deterministic per-user offset +
 * daily +1 step so:
 * - Different users of the same sign (e.g. 5 Geminis) see different comics the same day.
 * - A single user cycles through all 365 unique comics with zero repeats for a full year.
 */
export async function fetchDailyAiComic(params: {
  signId: string;
  dateIso: string;
  userId?: string | null;
}): Promise<OriginalMemeTemplate | null> {
  const sign = params.signId.trim().toLowerCase();
  const rawSeed = params.userId?.trim() || (await getDeviceSeed());
  const seed = rawSeed.replace(/[^a-zA-Z0-9:_-]/g, '').slice(0, 64) || 'guest';
  const cacheKey = `${COMIC_CACHE_PREFIX}${sign}:${params.dateIso}:${seed.slice(0, 16)}`;

  try {
    const raw = await AsyncStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as OriginalMemeTemplate;
      }
    }
  } catch {
    // Proceed to network fetch
  }

  const endpoint = getDailyComicEndpoint();
  if (!endpoint) return null;
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (anonKey) headers.apikey = anonKey;

    const query = `sign=${encodeURIComponent(sign)}&seed=${encodeURIComponent(seed)}&date=${encodeURIComponent(params.dateIso)}`;
    const res = await fetchWithTimeout(
      `${endpoint}?${query}`,
      { headers },
      6500,
      'Daily comic timed out'
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { comics?: OriginalMemeTemplate[] };
    const picked = Array.isArray(json.comics) && json.comics.length > 0 ? json.comics[0] : null;
    if (picked) {
      await AsyncStorage.setItem(cacheKey, JSON.stringify(picked)).catch(() => {});
    }
    return picked;
  } catch {
    return null;
  }
}
