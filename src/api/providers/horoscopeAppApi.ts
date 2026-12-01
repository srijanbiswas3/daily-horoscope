import { HoroscopeProvider, HoroscopeReading, HoroscopeRequest } from '../types';

const BASE_URL = 'https://horoscope-app-api.vercel.app/api/v1/get-horoscope';
const REQUEST_TIMEOUT_MS = 10000;

interface HoroscopeAppApiPayload {
  data?: {
    date?: string;
    horoscope_data?: string;
    horoscope?: string;
    week?: string;
    month?: string;
  };
  horoscope?: string;
  horoscope_data?: string;
  date?: string;
  status?: number;
  success?: boolean;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export const horoscopeAppApiProvider: HoroscopeProvider = {
  id: 'horoscope-app-api',
  name: 'Horoscope App API',
  supportedPeriods: ['daily', 'weekly', 'monthly'],

  async fetchHoroscope(
    request: HoroscopeRequest
  ): Promise<Omit<HoroscopeReading, 'fromCache'>> {
    const signParam = capitalize(request.sign);
    const params = new URLSearchParams({ sign: signParam });
    if (request.period === 'daily') {
      params.set('day', request.day ?? 'today');
    }

    const url = `${BASE_URL}/${request.period}?${params.toString()}`;
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Horoscope App API returned HTTP ${response.status}`);
      }

      const json = (await response.json()) as HoroscopeAppApiPayload;
      const text =
        json.data?.horoscope_data ??
        json.data?.horoscope ??
        json.horoscope_data ??
        json.horoscope;

      if (!text || typeof text !== 'string' || !text.trim()) {
        throw new Error('Horoscope App API returned an empty reading');
      }

      const dateLabel =
        json.data?.date ??
        json.data?.week ??
        json.data?.month ??
        json.date ??
        (request.period === 'daily' ? request.day ?? 'today' : request.period);

      return {
        sign: request.sign,
        period: request.period,
        day: request.period === 'daily' ? request.day ?? 'today' : undefined,
        dateLabel: String(dateLabel),
        text: text.trim(),
        providerName: this.name,
        fetchedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (timedOut) {
        throw new Error('Request to Horoscope App API timed out');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },
};
