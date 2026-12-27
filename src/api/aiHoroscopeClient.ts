import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getSupabaseClient } from '../lib/supabase';
import { toLocalIsoDate } from '../utils/date';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';
import { HoroscopePeriod } from './types';

export interface AiHoroscopeInsight {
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
  tokensRemaining?: number;
}

export interface AiRequestParams {
  sign: string;
  element: string;
  rulingPlanet: string;
  quality: string;
  period: HoroscopePeriod;
  name: string;
  bday: string;
  time?: string;
  birthPlace?: string;
  lifePath: number;
  destinyNumber: number;
  liveHoroscopeText: string;
  natalSummary?: string;
  activeTransits?: string[];
  question?: string;
  followUpContext?: Array<{ question: string; answer: string }>;
  language?: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';
}

const AI_CACHE_PREFIX = 'ai_horoscope_cache_v1:';

function getApiEndpoint(): string {
  const configuredBase = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (configuredBase) {
    return `${configuredBase.replace(/\/$/, '')}/api/ai-horoscope`;
  }
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (supabaseUrl) {
    return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/ai-horoscope`;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return '/api/ai-horoscope';
    }
  }
  return 'https://astrodrop-app.vercel.app/api/ai-horoscope';
}

export async function fetchAiHoroscope(
  params: AiRequestParams
): Promise<AiHoroscopeInsight> {
  const isQuestion = Boolean(params.question && params.question.trim().length > 0);
  const localDate = toLocalIsoDate(new Date());
  const timeKey = params.time?.trim() || 'notime';
  const langKey = params.language ?? 'en';
  const cacheKey = `${AI_CACHE_PREFIX}${langKey}:${params.sign}:${params.period}:${timeKey}:${localDate}`;

  if (!isQuestion) {
    try {
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as AiHoroscopeInsight;
        if (parsed.aiConfigured && parsed.vibeCheck) {
          return parsed;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
  }

  const endpoint = getApiEndpoint();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (anonKey && endpoint.includes('/functions/v1/')) {
    headers.apikey = anonKey;
  }
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    },
    25000,
    'Cosmic translator timed out'
  );

  let data: (AiHoroscopeInsight & { error?: string }) | null = null;
  try {
    data = (await response.json()) as AiHoroscopeInsight & { error?: string };
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || 'Unable to reach the cosmic translator right now.');
  }

  if (!data) {
    throw new Error('Unable to reach the cosmic translator right now.');
  }
  if (data.error) {
    throw new Error(data.error);
  }

  if (!isQuestion && data.aiConfigured && data.vibeCheck) {
    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // Ignore cache write error
    }
  }

  return data;
}
