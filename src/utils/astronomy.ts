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
 * Computes Tropical Ascendant (Rising Sign) from DOB, birth time, and coordinates.
 * Returns null if birth time or coordinates are missing.
 */
export function calculateRisingSign(params: {
  dobIso: string;
  birthTime?: string;
  lat?: number;
  lng?: number;
}): { sign: string; degree: number } | null {
  const parsedTime = parseBirthTime(params.birthTime);
  if (!parsedTime || typeof params.lat !== 'number' || typeof params.lng !== 'number') {
    return null;
  }

  const d = parseLocalIsoDate(params.dobIso);
  const localInstant = new Date(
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

  const y = -Math.cos(lstRad);
  const x = Math.sin(lstRad) * Math.cos(obliquityRad) + Math.tan(latRad) * Math.sin(obliquityRad);
  let ascDeg = (Math.atan2(y, x) * 180) / Math.PI;
  ascDeg = ((ascDeg % 360) + 360) % 360;

  const signIdx = Math.floor(ascDeg / 30) % 12;
  const degree = Number((ascDeg % 30).toFixed(1));
  return {
    sign: ZODIAC_ORDER[signIdx],
    degree,
  };
}

/**
 * Computes approximate Tropical Moon Sign from DOB and optional birth time
 * using Meeus lunar ecliptic longitude main terms (instantaneous offline fallback).
 */
export function calculateMoonSign(params: {
  dobIso: string;
  birthTime?: string;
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

  const lPrime = 218.3164477 + 481267.88123421 * t;
  const dMean = 297.8501921 + 445267.1114034 * t;
  const mSun = 357.5291092 + 35999.0502909 * t;
  const mMoon = 134.9633964 + 477198.8675055 * t;
  const fLat = 93.272095 + 483202.0175233 * t;

  const lonDeg =
    lPrime +
    6.289 * Math.sin(toRad(mMoon)) +
    1.274 * Math.sin(toRad(2 * dMean - mMoon)) +
    0.658 * Math.sin(toRad(2 * dMean)) +
    0.214 * Math.sin(toRad(2 * mMoon)) -
    0.186 * Math.sin(toRad(mSun)) -
    0.114 * Math.sin(toRad(2 * fLat));

  const normLon = ((lonDeg % 360) + 360) % 360;
  const signIdx = Math.floor(normLon / 30) % 12;
  const degree = Number((normLon % 30).toFixed(1));
  return {
    sign: ZODIAC_ORDER[signIdx],
    degree,
  };
}
