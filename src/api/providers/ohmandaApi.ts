import { HoroscopeProvider, HoroscopeReading, HoroscopeRequest } from '../types';

const BASE_URL = 'https://ohmanda.com/api/horoscope';
const REQUEST_TIMEOUT_MS = 10000;

interface OhmandaPayload {
  sign?: string;
  date?: string;
  horoscope?: string;
}

export const ohmandaApiProvider: HoroscopeProvider = {
  id: 'ohmanda-api',
  name: 'Ohmanda Horoscope API',
  supportedPeriods: ['daily'],

  async fetchHoroscope(
    request: HoroscopeRequest
  ): Promise<Omit<HoroscopeReading, 'fromCache'>> {
    if (request.period !== 'daily' || (request.day && request.day !== 'today')) {
      throw new Error('Ohmanda API only supports today daily readings');
    }

    const url = `${BASE_URL}/${request.sign.toLowerCase()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Ohmanda API returned HTTP ${response.status}`);
      }

      const json = (await response.json()) as OhmandaPayload;
      if (!json.horoscope || typeof json.horoscope !== 'string' || !json.horoscope.trim()) {
        throw new Error('Ohmanda API returned an empty reading');
      }

      return {
        sign: request.sign,
        period: 'daily',
        day: 'today',
        dateLabel: json.date ?? 'Today',
        text: json.horoscope.trim(),
        providerName: this.name,
        fetchedAt: new Date().toISOString(),
      };
    } finally {
      clearTimeout(timer);
    }
  },
};
