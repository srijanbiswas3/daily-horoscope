import { parseBirthTime } from './birthTime';
import { parseLocalIsoDate } from './date';

export const ZODIAC_ORDER = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export interface MoonPhaseInfo {
  name: string;
  illuminationPct: number;
  emoji: string;
}

/**
 * Calculates the current lunar phase name and illumination percentage
 * using the synodic month (29.53058867 days) from a known New Moon epoch.
 */
export function getMoonPhase(date: Date = new Date()): MoonPhaseInfo {
  const knownNewMoonUtc = Date.UTC(2000, 0, 6, 18, 14, 0);
  const synodicDays = 29.53058867;
  const daysSince = (date.getTime() - knownNewMoonUtc) / (1000 * 60 * 60 * 24);
  const cycle = ((daysSince % synodicDays) + synodicDays) % synodicDays;
  const phaseRatio = cycle / synodicDays;
  const illuminationPct = Math.round(((1 - Math.cos(phaseRatio * 2 * Math.PI)) / 2) * 100);

  if (phaseRatio < 0.03 || phaseRatio >= 0.97) {
    return { name: 'New Moon', illuminationPct, emoji: '🌑' };
  }
  if (phaseRatio < 0.22) {
    return { name: 'Waxing Crescent', illuminationPct, emoji: '🌒' };
  }
  if (phaseRatio < 0.28) {
    return { name: 'First Quarter', illuminationPct, emoji: '🌓' };
  }
  if (phaseRatio < 0.47) {
    return { name: 'Waxing Gibbous', illuminationPct, emoji: '🌔' };
  }
  if (phaseRatio < 0.53) {
    return { name: 'Full Moon', illuminationPct, emoji: '🌕' };
  }
  if (phaseRatio < 0.72) {
    return { name: 'Waning Gibbous', illuminationPct, emoji: '🌖' };
  }
  if (phaseRatio < 0.78) {
    return { name: 'Last Quarter', illuminationPct, emoji: '🌗' };
  }
  return { name: 'Waning Crescent', illuminationPct, emoji: '🌘' };
}

function toJulianDay(utcDate: Date): number {
  return utcDate.getTime() / 86400000 + 2440587.5;
}

/**
 * Approximate Lahiri (Chitra Paksha) Ayanamsa in degrees for a given Julian Day.
 * Reference epoch J2000.0 (2451545.0) ≈ 23.853°, precessing ~50.29"/year.
 */
function getLahiriAyanamsa(jd: number): number {
  const yearsFromJ2000 = (jd - 2451545.0) / 365.25;
  return 23.853 + 0.0139697 * yearsFromJ2000;
}

/**
 * Resolves a timezone IANA name (e.g. "Asia/Kolkata") into a UTC offset in minutes.
 * Returns undefined if unavailable or invalid.
 */
export function resolveUtcOffsetMinutes(timezone?: string): number | undefined {
  if (!timezone) return undefined;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date());
    const offsetStr = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    const match = offsetStr.match(/^GMT([+-]\d{1,2})(?::(\d{2}))?$/i);
    if (!match) return offsetStr.toUpperCase() === 'GMT' ? 0 : undefined;
    const hours = Number(match[1]);
    const mins = match[2] ? Number(match[2]) : 0;
    return hours * 60 + (hours < 0 ? -mins : mins);
  } catch {
    return undefined;
  }
}

/**
 * Computes Ascendant (Rising Sign) from DOB, birth time, and coordinates.
 * Supports both Western (Tropical) and Vedic (Sidereal Lahiri).
 * Returns null if birth time or coordinates are missing.
 */
export function calculateRisingSign(params: {
  dobIso: string;
  birthTime?: string;
  lat?: number;
  lng?: number;
  system?: 'vedic' | 'western';
  utcOffsetMinutes?: number;
  timezone?: string;
}): { sign: string; degree: number } | null {
  const parsedTime = parseBirthTime(params.birthTime);
  if (!parsedTime || typeof params.lat !== 'number' || typeof params.lng !== 'number') {
    return null;
  }

  const effectiveOffset =
    typeof params.utcOffsetMinutes === 'number'
      ? params.utcOffsetMinutes
      : resolveUtcOffsetMinutes(params.timezone);

  const d = parseLocalIsoDate(params.dobIso);
  const localInstant =
    typeof effectiveOffset === 'number'
      ? new Date(
          Date.UTC(
            d.getFullYear(),
            d.getMonth(),
            d.getDate(),
            parsedTime.hours,
            parsedTime.minutes,
            0
          ) -
            effectiveOffset * 60 * 1000
        )
      : new Date(
          d.getFullYear(),
          d.getMonth(),
          d.getDate(),
          parsedTime.hours,
          parsedTime.minutes,
          0
        );

  const jd = toJulianDay(localInstant);
  const t = (jd - 2451545.0) / 36525.0;

  // Greenwich Mean Sidereal Time in degrees
  let gmst =
    280.46061837 +
    360.98564736629 * (jd - 2451545.0) +
    0.000387933 * t * t -
    (t * t * t) / 38710000.0;
  gmst = ((gmst % 360) + 360) % 360;

  // Local Sidereal Time in radians
  const lstDeg = ((gmst + params.lng) % 360 + 360) % 360;
  const lstRad = (lstDeg * Math.PI) / 180;
  const latRad = (params.lat * Math.PI) / 180;
  const obliquityRad = ((23.439291 - 0.0130042 * t) * Math.PI) / 180;

  const y = Math.cos(lstRad);
  const x = -(Math.sin(lstRad) * Math.cos(obliquityRad) + Math.tan(latRad) * Math.sin(obliquityRad));
  let ascDeg = (Math.atan2(y, x) * 180) / Math.PI;
  if (params.system === 'vedic') {
    ascDeg -= getLahiriAyanamsa(jd);
  }
  ascDeg = ((ascDeg % 360) + 360) % 360;

  const signIdx = Math.floor(ascDeg / 30) % 12;
  const degree = Number((ascDeg % 30).toFixed(1));
  return {
    sign: ZODIAC_ORDER[signIdx],
    degree,
  };
}

/**
 * Computes approximate Sun Sign from DOB and optional birth time.
 * Uses solar ecliptic longitude and applies Lahiri Ayanamsa in Vedic mode.
 */
export function calculateSunSign(params: {
  dobIso: string;
  birthTime?: string;
  system?: 'vedic' | 'western';
}): { sign: string; degree: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.dobIso)) {
    return null;
  }
  const d = parseLocalIsoDate(params.dobIso);
  const parsedTime = parseBirthTime(params.birthTime);
  const hours = parsedTime ? parsedTime.hours : 12;
  const minutes = parsedTime ? parsedTime.minutes : 0;

  const localInstant = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    hours,
    minutes,
    0
  );
  const jd = toJulianDay(localInstant);
  const t = (jd - 2451545.0) / 36525.0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(toRad(m)) +
    (0.019993 - 0.000101 * t) * Math.sin(toRad(2 * m)) +
    0.000289 * Math.sin(toRad(3 * m));

  let lonDeg = l0 + c;
  if (params.system === 'vedic') {
    lonDeg -= getLahiriAyanamsa(jd);
  }
  const normLon = ((lonDeg % 360) + 360) % 360;
  const signIdx = Math.floor(normLon / 30) % 12;
  const degree = Number((normLon % 30).toFixed(1));
  return {
    sign: ZODIAC_ORDER[signIdx],
    degree,
  };
}

/**
 * Computes normalized Moon ecliptic longitude (0..360°) using Meeus main terms.
 * Supports Tropical ('western') and Sidereal Lahiri ('vedic').
 */
export function calculateMoonLongitude(params: {
  dobIso: string;
  birthTime?: string;
  system?: 'vedic' | 'western';
}): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.dobIso)) {
    return null;
  }
  const d = parseLocalIsoDate(params.dobIso);
  const parsedTime = parseBirthTime(params.birthTime);
  const hours = parsedTime ? parsedTime.hours : 12;
  const minutes = parsedTime ? parsedTime.minutes : 0;

  const localInstant = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    hours,
    minutes,
    0
  );
  const jd = toJulianDay(localInstant);
  const t = (jd - 2451545.0) / 36525.0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const lPrime = 218.3164477 + 481267.88123421 * t;
  const dMean = 297.8501921 + 445267.1114034 * t;
  const mSun = 357.5291092 + 35999.0502909 * t;
  const mMoon = 134.9633964 + 477198.8675055 * t;
  const fLat = 93.272095 + 483202.0175233 * t;

  const rawLonDeg =
    lPrime +
    6.289 * Math.sin(toRad(mMoon)) +
    1.274 * Math.sin(toRad(2 * dMean - mMoon)) +
    0.658 * Math.sin(toRad(2 * dMean)) +
    0.214 * Math.sin(toRad(2 * mMoon)) -
    0.186 * Math.sin(toRad(mSun)) -
    0.114 * Math.sin(toRad(2 * fLat));

  const lonDeg =
    params.system === 'vedic' ? rawLonDeg - getLahiriAyanamsa(jd) : rawLonDeg;
  return ((lonDeg % 360) + 360) % 360;
}

/**
 * Computes approximate Moon Sign from DOB and optional birth time
 * using Meeus lunar ecliptic longitude main terms (supports Tropical & Sidereal Lahiri).
 */
export function calculateMoonSign(params: {
  dobIso: string;
  birthTime?: string;
  system?: 'vedic' | 'western';
}): { sign: string; degree: number } | null {
  const normLon = calculateMoonLongitude(params);
  if (normLon === null) {
    return null;
  }
  const signIdx = Math.floor(normLon / 30) % 12;
  const degree = Number((normLon % 30).toFixed(1));
  return {
    sign: ZODIAC_ORDER[signIdx],
    degree,
  };
}
