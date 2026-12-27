import { parseLocalIsoDate } from './date';

export type ZodiacSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type ZodiacElement = 'Fire' | 'Earth' | 'Air' | 'Water';
export type ZodiacQuality = 'Cardinal' | 'Fixed' | 'Mutable';

export interface ZodiacSignInfo {
  id: ZodiacSignId;
  name: string;
  symbol: string;
  dateRange: string;
  element: ZodiacElement;
  quality: ZodiacQuality;
  rulingPlanet: string;
}

interface ZodiacBoundary extends ZodiacSignInfo {
  startMonth: number; // 1-12
  startDay: number;
  endMonth: number; // 1-12
  endDay: number;
}

export const ZODIAC_SIGNS: readonly ZodiacBoundary[] = [
  {
    id: 'capricorn',
    name: 'Capricorn',
    symbol: '♑',
    dateRange: 'Dec 22 – Jan 19',
    element: 'Earth',
    quality: 'Cardinal',
    rulingPlanet: 'Saturn',
    startMonth: 12,
    startDay: 22,
    endMonth: 1,
    endDay: 19,
  },
  {
    id: 'aquarius',
    name: 'Aquarius',
    symbol: '♒',
    dateRange: 'Jan 20 – Feb 18',
    element: 'Air',
    quality: 'Fixed',
    rulingPlanet: 'Uranus',
    startMonth: 1,
    startDay: 20,
    endMonth: 2,
    endDay: 18,
  },
  {
    id: 'pisces',
    name: 'Pisces',
    symbol: '♓',
    dateRange: 'Feb 19 – Mar 20',
    element: 'Water',
    quality: 'Mutable',
    rulingPlanet: 'Neptune',
    startMonth: 2,
    startDay: 19,
    endMonth: 3,
    endDay: 20,
  },
  {
    id: 'aries',
    name: 'Aries',
    symbol: '♈',
    dateRange: 'Mar 21 – Apr 19',
    element: 'Fire',
    quality: 'Cardinal',
    rulingPlanet: 'Mars',
    startMonth: 3,
    startDay: 21,
    endMonth: 4,
    endDay: 19,
  },
  {
    id: 'taurus',
    name: 'Taurus',
    symbol: '♉',
    dateRange: 'Apr 20 – May 20',
    element: 'Earth',
    quality: 'Fixed',
    rulingPlanet: 'Venus',
    startMonth: 4,
    startDay: 20,
    endMonth: 5,
    endDay: 20,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    symbol: '♊',
    dateRange: 'May 21 – Jun 20',
    element: 'Air',
    quality: 'Mutable',
    rulingPlanet: 'Mercury',
    startMonth: 5,
    startDay: 21,
    endMonth: 6,
    endDay: 20,
  },
  {
    id: 'cancer',
    name: 'Cancer',
    symbol: '♋',
    dateRange: 'Jun 21 – Jul 22',
    element: 'Water',
    quality: 'Cardinal',
    rulingPlanet: 'Moon',
    startMonth: 6,
    startDay: 21,
    endMonth: 7,
    endDay: 22,
  },
  {
    id: 'leo',
    name: 'Leo',
    symbol: '♌',
    dateRange: 'Jul 23 – Aug 22',
    element: 'Fire',
    quality: 'Fixed',
    rulingPlanet: 'Sun',
    startMonth: 7,
    startDay: 23,
    endMonth: 8,
    endDay: 22,
  },
  {
    id: 'virgo',
    name: 'Virgo',
    symbol: '♍',
    dateRange: 'Aug 23 – Sep 22',
    element: 'Earth',
    quality: 'Mutable',
    rulingPlanet: 'Mercury',
    startMonth: 8,
    startDay: 23,
    endMonth: 9,
    endDay: 22,
  },
  {
    id: 'libra',
    name: 'Libra',
    symbol: '♎',
    dateRange: 'Sep 23 – Oct 22',
    element: 'Air',
    quality: 'Cardinal',
    rulingPlanet: 'Venus',
    startMonth: 9,
    startDay: 23,
    endMonth: 10,
    endDay: 22,
  },
  {
    id: 'scorpio',
    name: 'Scorpio',
    symbol: '♏',
    dateRange: 'Oct 23 – Nov 21',
    element: 'Water',
    quality: 'Fixed',
    rulingPlanet: 'Pluto',
    startMonth: 10,
    startDay: 23,
    endMonth: 11,
    endDay: 21,
  },
  {
    id: 'sagittarius',
    name: 'Sagittarius',
    symbol: '♐',
    dateRange: 'Nov 22 – Dec 21',
    element: 'Fire',
    quality: 'Mutable',
    rulingPlanet: 'Jupiter',
    startMonth: 11,
    startDay: 22,
    endMonth: 12,
    endDay: 21,
  },
] as const;

export const ORDERED_ZODIAC_SIGNS: readonly ZodiacSignInfo[] = [
  ...ZODIAC_SIGNS.slice(3), // Aries..Sagittarius
  ...ZODIAC_SIGNS.slice(0, 3), // Capricorn..Pisces
];

/**
 * Determines the Western Sun Sign for a given YYYY-MM-DD date of birth.
 */
export function getZodiacSignFromDob(dobIso: string): ZodiacSignInfo {
  const date = parseLocalIsoDate(dobIso);
  const month = date.getMonth() + 1;
  const day = date.getDate();

  for (const sign of ZODIAC_SIGNS) {
    if (sign.startMonth > sign.endMonth) {
      // Wraps year boundary (Capricorn: Dec 22 - Jan 19)
      if (
        (month === sign.startMonth && day >= sign.startDay) ||
        (month === sign.endMonth && day <= sign.endDay)
      ) {
        return sign;
      }
    } else if (
      (month === sign.startMonth && day >= sign.startDay) ||
      (month === sign.endMonth && day <= sign.endDay)
    ) {
      return sign;
    }
  }

  return ZODIAC_SIGNS[0];
}

export function getZodiacSignById(id: ZodiacSignId): ZodiacSignInfo {
  const found = ZODIAC_SIGNS.find((s) => s.id === id);
  if (!found) {
    throw new Error(`Unknown zodiac sign: "${id}"`);
  }
  return found;
}

/**
 * Approximate Sidereal (Lahiri) solar ingress date ranges used in Vedic astrology
 * (shifted ~24 days later than Western Tropical Sun-sign dates).
 */
export const VEDIC_DATE_RANGES: Record<ZodiacSignId, string> = {
  aries: 'Apr 14 – May 14',
  taurus: 'May 15 – Jun 14',
  gemini: 'Jun 15 – Jul 15',
  cancer: 'Jul 16 – Aug 16',
  leo: 'Aug 17 – Sep 16',
  virgo: 'Sep 17 – Oct 16',
  libra: 'Oct 17 – Nov 15',
  scorpio: 'Nov 16 – Dec 15',
  sagittarius: 'Dec 16 – Jan 13',
  capricorn: 'Jan 14 – Feb 12',
  aquarius: 'Feb 13 – Mar 14',
  pisces: 'Mar 15 – Apr 13',
};

export function getZodiacDateRange(
  signId: ZodiacSignId,
  system: 'vedic' | 'western' = 'western'
): string {
  if (system === 'vedic') {
    return VEDIC_DATE_RANGES[signId];
  }
  return getZodiacSignById(signId).dateRange;
}
