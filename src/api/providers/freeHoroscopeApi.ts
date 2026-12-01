import { HoroscopeProvider, HoroscopeReading, HoroscopeRequest } from '../types';

const BASE_URL = 'https://freehoroscopeapi.com/api/v1/get-horoscope';
const REQUEST_TIMEOUT_MS = 8000;

interface FreeHoroscopeApiPayload {
  data?: {
    date?: string;
    period?: string;
    sign?: string;
    horoscope?: string;
  };
}

export const freeHoroscopeApiProvider: HoroscopeProvider = {
  id: 'free-horoscope-api',
  name: 'FreeHoroscopeAPI',
  supportedPeriods: ['daily', 'weekly', 'monthly'],

  async fetchHoroscope(
    request: HoroscopeRequest
  ): Promise<Omit<HoroscopeReading, 'fromCache'>> {
    if (request.period === 'daily' && request.day && request.day !== 'today') {
      throw new Error('FreeHoroscopeAPI only supports today for daily readings');
    }

    const url = `${BASE_URL}/${request.period}?sign=${encodeURIComponent(request.sign.toLowerCase())}`;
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
        throw new Error(`FreeHoroscopeAPI returned HTTP ${response.status}`);
      }

      const json = (await response.json()) as FreeHoroscopeApiPayload;
      const text = json.data?.horoscope;
      if (!text || typeof text !== 'string' || !text.trim()) {
        throw new Error('FreeHoroscopeAPI returned an empty reading');
      }

      return {
        sign: request.sign,
        period: request.period,
        day: request.period === 'daily' ? 'today' : undefined,
        dateLabel: json.data?.date ?? request.period,
        text: text.trim(),
        providerName: this.name,
        fetchedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (timedOut) {
        throw new Error('Request to FreeHoroscopeAPI timed out');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },
};
