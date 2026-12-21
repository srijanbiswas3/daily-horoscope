import AsyncStorage from '@react-native-async-storage/async-storage';
import { toLocalIsoDate } from '../utils/date';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';
import { commercialHoroscopeApiProvider } from './providers/commercialHoroscopeApi';
import { freeHoroscopeApiProvider } from './providers/freeHoroscopeApi';
import { horoscopeAppApiProvider } from './providers/horoscopeAppApi';
import { ohmandaApiProvider } from './providers/ohmandaApi';
import { HoroscopeProvider, HoroscopeReading, HoroscopeRequest } from './types';

export const CACHE_PREFIX = 'horoscope_cache_v1:';

const DEFAULT_PROVIDERS: readonly HoroscopeProvider[] = [
  commercialHoroscopeApiProvider,
  freeHoroscopeApiProvider,
  horoscopeAppApiProvider,
  ohmandaApiProvider,
];

function buildLastKnownKey(request: HoroscopeRequest): string {
  const sys = request.system ?? 'vedic';
  const lang = request.language ?? 'en';
  const dayKey = request.period === 'daily' ? request.day ?? 'today' : 'none';
  return `${CACHE_PREFIX}last:${lang}:${sys}:${request.sign}:${request.period}:${dayKey}`;
}

async function translateReadingText(
  text: string,
  targetLang: 'hi' | 'bn' | 'mr' | 'ta' | 'gu'
): Promise<string> {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (current && current.length + sentence.length + 1 > 440) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current);
  if (chunks.length === 0) return text;

  const translatedChunks = await Promise.all(
    chunks.map(async (chunk) => {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        chunk.slice(0, 460)
      )}&langpair=en|${targetLang}`;
      const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, 5000);
      if (!res.ok) throw new Error('Translate failed');
      const json = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      const translated = json.responseData?.translatedText?.trim();
      if (!translated || json.responseStatus !== 200) {
        throw new Error('Empty translation');
      }
      return translated;
    })
  );

  return translatedChunks.join(' ');
}

export interface GetHoroscopeOptions {
  forceRefresh?: boolean;
  providers?: readonly HoroscopeProvider[];
}

/**
 * Fetches a real horoscope reading using local daily cache first,
 * then primary and fallback live API providers. Never fabricates data.
 */
export async function getHoroscopeReading(
  request: HoroscopeRequest,
  options: GetHoroscopeOptions = {}
): Promise<HoroscopeReading> {
  const localDate = toLocalIsoDate(new Date());
  const sys = request.system ?? 'vedic';
  const lang = request.language ?? 'en';
  const dayKey = request.period === 'daily' ? request.day ?? 'today' : 'none';
  const cacheKey = `${CACHE_PREFIX}${lang}:${sys}:${request.sign}:${request.period}:${dayKey}:${localDate}`;
  const lastKnownKey = buildLastKnownKey(request);

  if (!options.forceRefresh) {
    try {
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as Omit<HoroscopeReading, 'fromCache'>;
        if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
          return { ...parsed, fromCache: true };
        }
      }
    } catch {
      // Ignore corrupt cache and fetch fresh data
    }
  }

  const providers = options.providers ?? DEFAULT_PROVIDERS;
  const errors: string[] = [];

  for (const provider of providers) {
    if (!provider.supportedPeriods.includes(request.period)) {
      continue;
    }
    if (
      provider.id === 'ohmanda-api' &&
      request.period === 'daily' &&
      request.day &&
      request.day !== 'today'
    ) {
      continue;
    }

    try {
      const liveReading = await provider.fetchHoroscope(request);
      const targetLang = request.language ?? 'en';
      const alreadyLocalized =
        liveReading.providerName.includes('Groq') ||
        liveReading.providerName.includes('Gemini') ||
        liveReading.providerName.includes('OpenAI');
      if (targetLang !== 'en' && !alreadyLocalized) {
        try {
          liveReading.text = await translateReadingText(liveReading.text, targetLang);
        } catch {
          // Keep original English reading if translation endpoint is unavailable
        }
      }
      try {
        const serialized = JSON.stringify(liveReading);
        await AsyncStorage.setItem(cacheKey, serialized);
        await AsyncStorage.setItem(lastKnownKey, serialized);
      } catch {
        // Cache write failure should not block displaying live data
      }
      return { ...liveReading, fromCache: false };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      errors.push(`${provider.name}: ${message}`);
    }
  }

  // Fallback to most recent saved reading for this sign/period if offline
  try {
    const fallback = await AsyncStorage.getItem(lastKnownKey);
    if (fallback) {
      const parsed = JSON.parse(fallback) as Omit<HoroscopeReading, 'fromCache'>;
      if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
        return { ...parsed, fromCache: true };
      }
    }
  } catch {
    // Ignore corrupt fallback
  }

  throw new Error(
    errors.length > 0
      ? `Unable to load live horoscope. ${errors[0]}`
      : 'No compatible horoscope provider available for this timeframe.'
  );
}
