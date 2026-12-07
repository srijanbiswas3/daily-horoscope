import { parseLocalIsoDate } from './date';

const MASTER_NUMBERS = new Set([11, 22, 33]);

const NUMBER_MEANINGS: Record<number, { title: string; summary: string }> = {
  1: { title: 'The Leader', summary: 'Independent, driven, and pioneering.' },
  2: { title: 'The Peacemaker', summary: 'Diplomatic, intuitive, and cooperative.' },
  3: { title: 'The Creator', summary: 'Expressive, optimistic, and communicative.' },
  4: { title: 'The Builder', summary: 'Grounded, disciplined, and dependable.' },
  5: { title: 'The Explorer', summary: 'Adaptable, curious, and freedom-seeking.' },
  6: { title: 'The Nurturer', summary: 'Responsible, warm, and harmony-focused.' },
  7: { title: 'The Seeker', summary: 'Analytical, reflective, and insightful.' },
  8: { title: 'The Achiever', summary: 'Ambitious, strategic, and resourceful.' },
  9: { title: 'The Humanitarian', summary: 'Compassionate, wise, and broad-minded.' },
  11: { title: 'The Intuitive', summary: 'Visionary, perceptive, and inspiring.' },
  22: { title: 'The Master Builder', summary: 'Practical idealist who turns vision into reality.' },
  33: { title: 'The Master Teacher', summary: 'Empathetic, uplifting, and service-oriented.' },
};

/**
 * Reduces a positive integer to 1-9 or a Master Number (11, 22, 33).
 */
export function reduceNumerologyNumber(value: number): number {
  let current = Math.abs(Math.trunc(value));
  while (current > 9 && !MASTER_NUMBERS.has(current)) {
    let sum = 0;
    for (const ch of String(current)) {
      sum += Number(ch);
    }
    current = sum;
  }
  return current;
}

const MULANK_PLANETS: Record<number, string> = {
  1: 'Sun (Surya)',
  2: 'Moon (Chandra)',
  3: 'Jupiter (Guru)',
  4: 'Rahu',
  5: 'Mercury (Budha)',
  6: 'Venus (Shukra)',
  7: 'Ketu',
  8: 'Saturn (Shani)',
  9: 'Mars (Mangal)',
};

/**
 * Calculates the Vedic Mulank (Birth Day Number, 1-9) from YYYY-MM-DD.
 * Mulank always reduces the day of the month to a single digit (1-9).
 */
export function getMulankNumber(dobIso: string): {
  number: number;
  planet: string;
  title: string;
  summary: string;
} {
  const dob = parseLocalIsoDate(dobIso);
  let current = Math.max(1, dob.getDate());
  while (current > 9) {
    let sum = 0;
    for (const ch of String(current)) {
      sum += Number(ch);
    }
    current = sum;
  }
  const meaning = NUMBER_MEANINGS[current];
  return {
    number: current,
    planet: MULANK_PLANETS[current] ?? 'Sun (Surya)',
    ...meaning,
  };
}

/**
 * Calculates the Pythagorean Life Path Number from a YYYY-MM-DD date of birth.
 */
export function getLifePathNumber(dobIso: string): {
  number: number;
  title: string;
  summary: string;
} {
  const dob = parseLocalIsoDate(dobIso);
  const year = reduceNumerologyNumber(dob.getFullYear());
  const month = reduceNumerologyNumber(dob.getMonth() + 1);
  const day = reduceNumerologyNumber(dob.getDate());
  const number = reduceNumerologyNumber(year + month + day);
  const meaning = NUMBER_MEANINGS[number] ?? NUMBER_MEANINGS[reduceNumerologyNumber(number)];
  return { number, ...meaning };
}

/**
 * Calculates the Pythagorean Expression / Destiny Number from a person's name.
 * Maps A-Z -> 1-9 cyclically (A=1..I=9, J=1..R=9, S=1..Z=8).
 */
export function getDestinyNumber(name: string): {
  number: number;
  title: string;
  summary: string;
} {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '');
  if (!letters) {
    return { number: 1, ...NUMBER_MEANINGS[1] };
  }

  let total = 0;
  for (let i = 0; i < letters.length; i += 1) {
    const code = letters.charCodeAt(i) - 64; // A=1 .. Z=26
    const value = ((code - 1) % 9) + 1;
    total += value;
  }

  const number = reduceNumerologyNumber(total);
  const meaning = NUMBER_MEANINGS[number] ?? NUMBER_MEANINGS[reduceNumerologyNumber(number)];
  return { number, ...meaning };
}
