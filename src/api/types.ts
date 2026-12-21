import { ZodiacSignId } from '../utils/zodiac';

export type HoroscopePeriod = 'daily' | 'weekly' | 'monthly';
export type HoroscopeDayOffset = 'yesterday' | 'today' | 'tomorrow';

export interface HoroscopeRequest {
  sign: ZodiacSignId;
  period: HoroscopePeriod;
  day?: HoroscopeDayOffset;
  system?: 'vedic' | 'western';
  language?: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';
}

export interface HoroscopeReading {
  sign: ZodiacSignId;
  period: HoroscopePeriod;
  day?: HoroscopeDayOffset;
  dateLabel: string;
  text: string;
  providerName: string;
  fetchedAt: string;
  fromCache: boolean;
}

export interface HoroscopeProvider {
  readonly id: string;
  readonly name: string;
  readonly supportedPeriods: readonly HoroscopePeriod[];
  fetchHoroscope(request: HoroscopeRequest): Promise<Omit<HoroscopeReading, 'fromCache'>>;
}
