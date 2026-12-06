import { parseLocalIsoDate } from './date';

export interface ParsedBirthInstant {
  isoUtc: string;
  timeKnown: boolean;
  displayTime: string;
}

/**
 * Parses a flexible birth time string ("08:30 AM", "20:15", "8:05 pm")
 * into hours (0-23) and minutes (0-59). Returns null if empty/invalid.
 */
export function parseBirthTime(raw?: string): { hours: number; minutes: number } | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim().toUpperCase();

  const match = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3];

  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    if (meridiem === 'PM' && hours !== 12) hours += 12;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return { hours, minutes };
}

/**
 * Converts YYYY-MM-DD + optional birth time into a UTC ISO timestamp
 * suitable for FreeHoroscopeAPI's /api/v1/planetary-positions endpoint.
 */
export function toBirthUtcIso(dobIso: string, rawTime?: string): ParsedBirthInstant {
  const baseDate = parseLocalIsoDate(dobIso);
  const parsedTime = parseBirthTime(rawTime);

  if (!parsedTime) {
    // Noon UTC fallback when birth time is unknown
    const noonUtc = new Date(
      Date.UTC(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 12, 0, 0)
    );
    return {
      isoUtc: noonUtc.toISOString().replace(/\.\d{3}Z$/, 'Z'),
      timeKnown: false,
      displayTime: 'Unknown (noon estimate)',
    };
  }

  const localInstant = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    parsedTime.hours,
    parsedTime.minutes,
    0
  );

  const hh = String(parsedTime.hours).padStart(2, '0');
  const mm = String(parsedTime.minutes).padStart(2, '0');

  return {
    isoUtc: localInstant.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    timeKnown: true,
    displayTime: `${hh}:${mm}`,
  };
}
