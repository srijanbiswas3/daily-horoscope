import { calculateMoonLongitude, ZODIAC_ORDER } from './astronomy';

export interface KundliPersonMoon {
  longitude: number;
  rashiIdx: number; // 0..11 (Aries..Pisces)
  rashi: string;
  nakshatraIdx: number; // 0..26
  nakshatra: string;
  pada: number; // 1..4
}

export interface KootaItem {
  key: 'varna' | 'vashya' | 'tara' | 'yoni' | 'maitri' | 'gana' | 'bhakoot' | 'nadi';
  name: string;
  score: number;
  max: number;
  meaning: string;
}

export interface KundliMatchResult {
  totalScore: number;
  maxScore: 36;
  percentage: number;
  verdict: string;
  summary: string;
  personA: KundliPersonMoon;
  personB: KundliPersonMoon;
  kootas: KootaItem[];
  doshas: string[];
  greenFlags: string[];
  redFlags: string[];
  bestDateIdea: string;
}

export const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

// Rashi lord index: 0=Sun, 1=Moon, 2=Mars, 3=Mercury, 4=Jupiter, 5=Venus, 6=Saturn
const RASHI_LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4] as const;

// Varna rank per Rashi (0=Shudra, 1=Vaishya, 2=Kshatriya, 3=Brahmin)
// Fire=Kshatriya, Earth=Vaishya, Air=Shudra, Water=Brahmin
const RASHI_VARNA = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3] as const;

// Vashya group per Rashi: 0=Chatushpada, 1=Manava, 2=Jalachara, 3=Vanachara, 4=Keeta
const RASHI_VASHYA = [0, 0, 1, 2, 3, 1, 1, 4, 1, 2, 1, 2] as const;
const VASHYA_MATRIX: readonly (readonly number[])[] = [
  [2, 0.5, 1, 0, 1],
  [0.5, 2, 0.5, 0, 0],
  [1, 0.5, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 0, 1, 0, 2],
];

// Yoni animal index (0..13) per Nakshatra
// 0=Horse,1=Elephant,2=Sheep,3=Snake,4=Dog,5=Cat,6=Rat,7=Cow,8=Buffalo,9=Tiger,10=Deer,11=Monkey,12=Mongoose,13=Lion
const NAK_YONI = [
  0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1,
] as const;
const YONI_ENEMIES: readonly [number, number][] = [
  [0, 8], // Horse vs Buffalo
  [1, 13], // Elephant vs Lion
  [2, 11], // Sheep vs Monkey
  [3, 12], // Snake vs Mongoose
  [4, 10], // Dog vs Deer
  [5, 6], // Cat vs Rat
  [7, 9], // Cow vs Tiger
];

// Planetary friendship matrix (0=Sun,1=Moon,2=Mars,3=Mercury,4=Jupiter,5=Venus,6=Saturn)
// 1=Friend, 0=Neutral, -1=Enemy
const PLANET_REL: readonly (readonly number[])[] = [
  [1, 1, 1, 0, 1, -1, -1], // Sun
  [1, 1, 0, 1, 0, 0, 0], // Moon
  [1, 1, 1, -1, 1, 0, 0], // Mars
  [1, -1, 0, 1, 0, 1, 0], // Mercury
  [1, 1, 1, -1, 1, -1, 0], // Jupiter
  [-1, -1, 0, 1, 0, 1, 1], // Venus
  [-1, -1, -1, 1, 0, 1, 1], // Saturn
];

// Gana per Nakshatra: 0=Deva, 1=Manushya, 2=Rakshasa
const NAK_GANA = [
  0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0,
] as const;
const GANA_MATRIX: readonly (readonly number[])[] = [
  [6, 6, 1],
  [5, 6, 0],
  [1, 0, 6],
];

// Nadi per Nakshatra: 0=Adi, 1=Madhya, 2=Antya
const NAK_NADI = [
  0, 1, 2, 2, 1, 0, 0, 1, 2, 0, 1, 2, 2, 1, 0, 0, 1, 2, 0, 1, 2, 2, 1, 0, 0, 1, 2,
] as const;

export function getKundliPersonMoon(
  dobIso: string,
  birthTime?: string
): KundliPersonMoon | null {
  const lon = calculateMoonLongitude({ dobIso, birthTime, system: 'vedic' });
  if (lon === null) return null;
  const rashiIdx = Math.floor(lon / 30) % 12;
  const nakSpan = 360 / 27; // 13°20'
  const nakshatraIdx = Math.floor(lon / nakSpan) % 27;
  const degInNak = lon - nakshatraIdx * nakSpan;
  const pada = Math.min(4, Math.floor(degInNak / (nakSpan / 4)) + 1);
  return {
    longitude: lon,
    rashiIdx,
    rashi: ZODIAC_ORDER[rashiIdx],
    nakshatraIdx,
    nakshatra: NAKSHATRAS[nakshatraIdx],
    pada,
  };
}

function getYoniScore(yA: number, yB: number): number {
  if (yA === yB) return 4;
  if (YONI_ENEMIES.some(([x, y]) => (x === yA && y === yB) || (x === yB && y === yA))) {
    return 0;
  }
  return Math.abs(yA - yB) % 2 === 0 ? 3 : 2;
}

function getMaitriScore(lordA: number, lordB: number): number {
  if (lordA === lordB) return 5;
  const ab = PLANET_REL[lordA][lordB];
  const ba = PLANET_REL[lordB][lordA];
  if (ab === 1 && ba === 1) return 5;
  if ((ab === 1 && ba === 0) || (ab === 0 && ba === 1)) return 4;
  if (ab === 0 && ba === 0) return 3;
  if ((ab === 1 && ba === -1) || (ab === -1 && ba === 1)) return 1;
  if ((ab === 0 && ba === -1) || (ab === -1 && ba === 0)) return 0.5;
  return 0;
}

function getBhakootScore(rA: number, rB: number): number {
  const diff = ((rB - rA + 12) % 12) + 1; // 1..12
  // Auspicious: 1-1, 1-7, 3-11, 4-10
  if (diff === 1 || diff === 3 || diff === 4 || diff === 7 || diff === 10 || diff === 11) {
    return 7;
  }
  // 2-12, 5-9, 6-8 => Bhakoot Dosha
  return 0;
}

export function calculateKundliMatch(params: {
  dobA: string;
  dobB: string;
  birthTimeA?: string;
  birthTimeB?: string;
  genderA?: 'male' | 'female' | 'nonbinary';
  genderB?: 'male' | 'female' | 'nonbinary';
}): KundliMatchResult | null {
  const personA = getKundliPersonMoon(params.dobA, params.birthTimeA);
  const personB = getKundliPersonMoon(params.dobB, params.birthTimeB);
  if (!personA || !personB) return null;

  // In traditional Ashta-Koota matching, Varna & Vashya are directional (Groom → Bride).
  // If Female is entered first and Male second, orient the calculation Male (Groom) → Female (Bride).
  const swapForRole = params.genderA === 'female' && params.genderB === 'male';
  const groom = swapForRole ? personB : personA;
  const bride = swapForRole ? personA : personB;

  // 1. Varna (1)
  const varna = RASHI_VARNA[groom.rashiIdx] >= RASHI_VARNA[bride.rashiIdx] ? 1 : 0;

  // 2. Vashya (2)
  const vashya = VASHYA_MATRIX[RASHI_VASHYA[groom.rashiIdx]][RASHI_VASHYA[bride.rashiIdx]];

  // 3. Tara (3)
  const goodTara = (dist: number) => {
    const rem = ((dist % 9) + 9) % 9;
    return [1, 2, 4, 6, 8, 0].includes(rem);
  };
  const taraAB = goodTara(((bride.nakshatraIdx - groom.nakshatraIdx + 27) % 27) + 1);
  const taraBA = goodTara(((groom.nakshatraIdx - bride.nakshatraIdx + 27) % 27) + 1);
  const tara = taraAB && taraBA ? 3 : taraAB || taraBA ? 1.5 : 0;

  // 4. Yoni (4)
  const yoni = getYoniScore(NAK_YONI[groom.nakshatraIdx], NAK_YONI[bride.nakshatraIdx]);

  // 5. Graha Maitri (5)
  const maitri = getMaitriScore(RASHI_LORD[groom.rashiIdx], RASHI_LORD[bride.rashiIdx]);

  // 6. Gana (6)
  const gana = GANA_MATRIX[NAK_GANA[groom.nakshatraIdx]][NAK_GANA[bride.nakshatraIdx]];

  // 7. Bhakoot (7)
  const bhakoot = getBhakootScore(groom.rashiIdx, bride.rashiIdx);

  // 8. Nadi (8)
  const nadi = NAK_NADI[groom.nakshatraIdx] !== NAK_NADI[bride.nakshatraIdx] ? 8 : 0;

  const kootas: KootaItem[] = [
    { key: 'varna', name: 'Varna', score: varna, max: 1, meaning: 'Work ethic & ego balance' },
    { key: 'vashya', name: 'Vashya', score: vashya, max: 2, meaning: 'Mutual pull & influence' },
    { key: 'tara', name: 'Tara', score: tara, max: 3, meaning: 'Luck & shared wellbeing' },
    { key: 'yoni', name: 'Yoni', score: yoni, max: 4, meaning: 'Chemistry & intimacy' },
    { key: 'maitri', name: 'Graha Maitri', score: maitri, max: 5, meaning: 'Friendship & mindset' },
    { key: 'gana', name: 'Gana', score: gana, max: 6, meaning: 'Temperament & reactions' },
    { key: 'bhakoot', name: 'Bhakoot', score: bhakoot, max: 7, meaning: 'Love, family & growth' },
    { key: 'nadi', name: 'Nadi', score: nadi, max: 8, meaning: 'Vitality & long-term sync' },
  ];

  const totalScore = Number(
    kootas.reduce((sum, item) => sum + item.score, 0).toFixed(1)
  );
  // Keep raw totalScore / 36 strictly Ashtakoota-accurate, while clamping displayed %
  // away from unrealistic 0% or 100% extremes.
  const percentage = Math.min(94, Math.max(20, Math.round((totalScore / 36) * 100)));

  const doshas: string[] = [];
  if (nadi === 0) {
    doshas.push('Nadi Dosha (same Nadi) — traditionally balanced by checking Navamsa & exact birth time.');
  }
  if (bhakoot === 0) {
    doshas.push('Bhakoot Dosha — different emotional pacing; strong Graha Maitri helps soften it.');
  }

  let verdict = 'Challenging Match';
  let summary = 'Different emotional rhythms — patience and clear boundaries matter most here.';
  if (totalScore >= 28) {
    verdict = 'Excellent Match (Uttam)';
    summary = 'Strong Vedic harmony across mindset, chemistry, and long-term partnership.';
  } else if (totalScore >= 22) {
    verdict = 'Very Good Match';
    summary = 'Solid natural compatibility with balanced strengths and warm family harmony.';
  } else if (totalScore >= 18) {
    verdict = 'Acceptable Match';
    summary = 'Workable long-term match — steady communication bridges the gaps well.';
  }

  const greenFlags = kootas
    .filter((k) => k.score / k.max >= 0.7)
    .slice(0, 2)
    .map((k) => `Strong ${k.name} (${k.score}/${k.max}) — ${k.meaning.toLowerCase()}`);

  const redFlags = kootas
    .filter((k) => k.score / k.max <= 0.35)
    .slice(0, 2)
    .map((k) => `Low ${k.name} (${k.score}/${k.max}) — watch ${k.meaning.toLowerCase()}`);

  return {
    totalScore,
    maxScore: 36,
    percentage,
    verdict,
    summary,
    personA,
    personB,
    kootas,
    doshas,
    greenFlags:
      greenFlags.length > 0
        ? greenFlags
        : ['Balanced growth areas across the 8 Kootas'],
    redFlags:
      redFlags.length > 0
        ? redFlags
        : ['No major Koota clash detected — keep expectations open'],
    bestDateIdea:
      totalScore >= 22
        ? 'Cozy traditional dinner or quiet sunset walk together'
        : 'Low-pressure coffee catch-up to talk through daily routines',
  };
}
