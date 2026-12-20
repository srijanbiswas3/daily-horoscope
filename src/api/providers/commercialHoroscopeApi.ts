import { Platform } from 'react-native';
import { toLocalIsoDate } from '../../utils/date';
import { fetchWithTimeout } from '../../utils/fetchWithTimeout';
import { HoroscopeProvider, HoroscopeReading, HoroscopeRequest } from '../types';

function getCommercialEndpoint(): string {
  const configuredBase = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (configuredBase) {
    return `${configuredBase.replace(/\/$/, '')}/api/commercial-horoscope`;
  }
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (supabaseUrl) {
    return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/commercial-horoscope`;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return '/api/commercial-horoscope';
    }
  }
  return 'https://astrodrop-app.vercel.app/api/commercial-horoscope';
}

export const commercialHoroscopeApiProvider: HoroscopeProvider = {
  id: 'commercial-horoscope-api',
  name: 'Cosmic Daily Engine',
  supportedPeriods: ['daily', 'weekly', 'monthly'],
  async fetchHoroscope(
    request: HoroscopeRequest
  ): Promise<Omit<HoroscopeReading, 'fromCache'>> {
    const system = request.system === 'western' ? 'western' : 'vedic';
    const lang = request.language ?? 'en';
    const day = request.period === 'daily' ? request.day ?? 'today' : 'today';
    const endpoint = getCommercialEndpoint();
    const url = `${endpoint}?sign=${encodeURIComponent(request.sign)}&system=${encodeURIComponent(system)}&period=${encodeURIComponent(request.period)}&day=${encodeURIComponent(day)}&lang=${encodeURIComponent(lang)}`;

    const headers: Record<string, string> = { Accept: 'application/json' };
    const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (anonKey && endpoint.includes('/functions/v1/')) {
      headers.apikey = anonKey;
    }

    const res = await fetchWithTimeout(
      url,
      { headers },
      7000,
      'Cosmic daily engine timed out'
    );

    if (!res.ok) {
      throw new Error(`Commercial endpoint returned ${res.status}`);
    }

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('Commercial endpoint did not return JSON');
    }

    const json = (await res.json()) as {
      commercialConfigured?: boolean;
      readingText?: string;
      dateLabel?: string;
      provider?: string;
      data?: { prediction?: string; horoscope?: string };
    };

    const text =
      json.readingText?.trim() ||
      json.data?.prediction?.trim() ||
      json.data?.horoscope?.trim();

    if (!json.commercialConfigured || !text) {
      throw new Error('Commercial horoscope engine not configured');
    }

    return {
      sign: request.sign,
      period: request.period,
      day: request.day,
      dateLabel: json.dateLabel || toLocalIsoDate(new Date()),
      text,
      providerName: json.provider || 'Cosmic Daily Engine',
      fetchedAt: new Date().toISOString(),
    };
  },
};
