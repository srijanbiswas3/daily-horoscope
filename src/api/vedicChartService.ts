import AsyncStorage from '@react-native-async-storage/async-storage';
import { toBirthUtcIso } from '../utils/birthTime';
import { toLocalIsoDate } from '../utils/date';
import { getCachedOrFetchNatal } from './natalChartService';

const PLANETARY_URL = 'https://freehoroscopeapi.com/api/v1/planetary-positions';
const VEDIC_NATAL_CACHE = 'vedic_sidereal_natal_v1:';
const VEDIC_SKY_CACHE = 'vedic_sidereal_sky_v1:';
const TIMEOUT_MS = 8000;

export const VEDIC_SIGNS = [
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

export interface SiderealBody {
  sign: string;
  degrees_in_sign: number;
  longitude: number;
  retrograde: boolean;
  nakshatra?: string;
  pada?: number;
}

interface SiderealResponse {
  datetime: string;
  zodiac: string;
  bodies: Record<string, SiderealBody>;
}

export interface VedicHouse {
  houseNumber: number; // 1..12 (Chandra Kundli from Natal Moon)
  sign: string;
  planets: string[]; // Short codes: Su, Mo, Ma, Me, Ju, Ve, Sa, Ra, Ke
}

export interface DoshaCheck {
  name: string;
  present: boolean;
  summary: string;
}

export interface VedicInsights {
  timeKnown: boolean;
  displayTime: string;
  rashi: string; // Natal Moon Sign (Sidereal)
  nakshatra: string;
  pada: number;
  suryaSign: string; // Natal Sun Sign (Sidereal)
  houses: VedicHouse[];
  westernHouses: VedicHouse[];
  westernSunSign: string;
  westernMoonSign: string;
  doshas: DoshaCheck[];
  activeDoshaCount: number;
  love: string;
  career: string;
  health: string;
  wealth: string;
  obstacles: string;
}

const SHORT_CODES: Record<string, string> = {
  sun: 'Su',
  moon: 'Mo',
  mars: 'Ma',
  mercury: 'Me',
  jupiter: 'Ju',
  venus: 'Ve',
  saturn: 'Sa',
  rahu: 'Ra',
  ketu: 'Ke',
};

function signIndex(signName: string): number {
  const idx = VEDIC_SIGNS.findIndex(
    (s) => s.toLowerCase() === signName.trim().toLowerCase()
  );
  return idx >= 0 ? idx : 0;
}

function getHouseFromMoon(planetSign: string, moonSign: string): number {
  const pIdx = signIndex(planetSign);
  const mIdx = signIndex(moonSign);
  return ((pIdx - mIdx + 12) % 12) + 1;
}

function getNextSignName(currentSign: string): string {
  const idx = signIndex(currentSign);
  return VEDIC_SIGNS[(idx + 1) % 12];
}

function estimateSignShiftTimeline(
  degreesInSign: number,
  avgDegPerDay: number
): string {
  const remainingDeg = Math.max(0.5, 30 - degreesInSign);
  const days = Math.round(remainingDeg / avgDegPerDay);
  if (days >= 45) {
    const months = Math.max(1, Math.round(days / 30));
    return `~${months} month${months > 1 ? 's' : ''}`;
  }
  return `~${days} day${days > 1 ? 's' : ''}`;
}

function isKaalSarpPresent(bodies: Record<string, SiderealBody>): boolean {
  const rahu = bodies.rahu?.longitude;
  const ketu = bodies.ketu?.longitude;
  if (typeof rahu !== 'number' || typeof ketu !== 'number') return false;

  const classical = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']
    .map((k) => bodies[k]?.longitude)
    .filter((v): v is number => typeof v === 'number');

  if (classical.length < 7) return false;

  const spanRahuToKetu = (ketu - rahu + 360) % 360;
  const allOnArc1 = classical.every((lon) => ((lon - rahu + 360) % 360) <= spanRahuToKetu);
  const allOnArc2 = classical.every((lon) => ((lon - ketu + 360) % 360) <= (360 - spanRahuToKetu));
  return allOnArc1 || allOnArc2;
}

async function fetchSidereal(datetimeIso?: string): Promise<SiderealResponse> {
  const params = new URLSearchParams({ zodiac: 'sidereal' });
  if (datetimeIso) params.set('datetime', datetimeIso);

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const res = await fetch(`${PLANETARY_URL}?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Vedic planetary API error (${res.status})`);
    return (await res.json()) as SiderealResponse;
  } catch (err) {
    if (timedOut) throw new Error('Vedic chart request timed out');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function getCachedNatalSidereal(isoUtc: string): Promise<SiderealResponse> {
  const key = `${VEDIC_NATAL_CACHE}${isoUtc}`;
  try {
    const cached = await AsyncStorage.getItem(key);
    if (cached) return JSON.parse(cached) as SiderealResponse;
  } catch {
    // ignore
  }
  const fresh = await fetchSidereal(isoUtc);
  try {
    await AsyncStorage.setItem(key, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  return fresh;
}

async function getCachedSkySidereal(): Promise<SiderealResponse> {
  const key = `${VEDIC_SKY_CACHE}${toLocalIsoDate(new Date())}`;
  try {
    const cached = await AsyncStorage.getItem(key);
    if (cached) return JSON.parse(cached) as SiderealResponse;
  } catch {
    // ignore
  }
  const fresh = await fetchSidereal();
  try {
    await AsyncStorage.setItem(key, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  return fresh;
}

export async function getVedicChartInsights(
  dobIso: string,
  rawBirthTime?: string,
  options: { includePremiumInsights?: boolean } = {}
): Promise<VedicInsights> {
  const { isoUtc, timeKnown, displayTime } = toBirthUtcIso(dobIso, rawBirthTime);
  const includePremium = options.includePremiumInsights ?? false;

  const [natal, tropicalNatal, sky] = await Promise.all([
    getCachedNatalSidereal(isoUtc),
    getCachedOrFetchNatal(isoUtc).catch(() => null),
    includePremium
      ? getCachedSkySidereal()
      : getCachedSkySidereal().catch(() => null),
  ]);

  const moon = natal.bodies.moon;
  const sun = natal.bodies.sun;
  const mars = natal.bodies.mars;
  const mercury = natal.bodies.mercury;
  const jupiter = natal.bodies.jupiter;
  const venus = natal.bodies.venus;
  const saturn = natal.bodies.saturn;
  const rahu = natal.bodies.rahu;

  const moonSign = moon.sign;
  const moonIdx = signIndex(moonSign);

  const houses: VedicHouse[] = Array.from({ length: 12 }, (_, i) => ({
    houseNumber: i + 1,
    sign: VEDIC_SIGNS[(moonIdx + i) % 12],
    planets: [],
  }));

  for (const [key, code] of Object.entries(SHORT_CODES)) {
    const body = natal.bodies[key];
    if (!body) continue;
    const houseNum = getHouseFromMoon(body.sign, moonSign);
    houses[houseNum - 1].planets.push(body.retrograde ? `${code}(R)` : code);
  }

  const westernSourceBodies = tropicalNatal?.bodies ?? natal.bodies;
  const westernSunSign = westernSourceBodies.sun?.sign ?? sun.sign;
  const westernMoonSign = westernSourceBodies.moon?.sign ?? moonSign;
  const westernHouses: VedicHouse[] = VEDIC_SIGNS.map((signName, idx) => ({
    houseNumber: idx + 1,
    sign: signName,
    planets: [],
  }));

  for (const [key, code] of Object.entries(SHORT_CODES)) {
    const body = westernSourceBodies[key];
    if (!body) continue;
    const idx = signIndex(body.sign);
    westernHouses[idx].planets.push(body.retrograde ? `${code}(R)` : code);
  }

  // 1. Mangal Dosha (Mars in 1, 2, 4, 7, 8, 12 from Chandra Lagna)
  const marsHouse = getHouseFromMoon(mars.sign, moonSign);
  const mangalPresent = [1, 2, 4, 7, 8, 12].includes(marsHouse);

  // 2. Kaal Sarp Dosha
  const kaalSarpPresent = isKaalSarpPresent(natal.bodies);

  // 3. Sade Sati (Today's Saturn in 12th, 1st, or 2nd from Natal Moon)
  const skySaturn = sky?.bodies.saturn;
  const saturnTransitHouse = skySaturn ? getHouseFromMoon(skySaturn.sign, moonSign) : 0;
  const sadeSatiActive = skySaturn ? [12, 1, 2].includes(saturnTransitHouse) : false;

  const activeDoshaCount =
    Number(mangalPresent) + Number(kaalSarpPresent) + Number(sadeSatiActive);

  if (!includePremium || !sky || !skySaturn) {
    return {
      timeKnown,
      displayTime,
      rashi: moonSign,
      nakshatra: moon.nakshatra ?? 'Sidereal',
      pada: moon.pada ?? 1,
      suryaSign: sun.sign,
      houses,
      westernHouses,
      westernSunSign,
      westernMoonSign,
      doshas: [],
      activeDoshaCount,
      love: '',
      career: '',
      health: '',
      wealth: '',
      obstacles: '',
    };
  }

  const doshas: DoshaCheck[] = [
    {
      name: 'Mangal Dosha',
      present: mangalPresent,
      summary: mangalPresent
        ? `Present — Natal Mars (${mars.sign}) sits in House ${marsHouse} from your Moon.`
        : `Not present — Natal Mars (${mars.sign}) sits in House ${marsHouse} from your Moon.`,
    },
    {
      name: 'Kaal Sarp Dosha',
      present: kaalSarpPresent,
      summary: kaalSarpPresent
        ? `Present — All classical grahas sit between Rahu (${rahu.sign}) and Ketu.`
        : `Not present — Grahas are balanced outside the Rahu–Ketu axis.`,
    },
    {
      name: 'Shani Sade Sati',
      present: sadeSatiActive,
      summary: sadeSatiActive
        ? `Active — Today’s Saturn (${skySaturn.sign}) is transiting House ${saturnTransitHouse} from your Moon.`
        : `Inactive — Today’s Saturn (${skySaturn.sign}) is in House ${saturnTransitHouse} from your Moon.`,
    },
  ];

  const jupiterHouse = getHouseFromMoon(jupiter.sign, moonSign);
  const venusHouse = getHouseFromMoon(venus.sign, moonSign);
  const mercuryHouse = getHouseFromMoon(mercury.sign, moonSign);
  const sunHouse = getHouseFromMoon(sun.sign, moonSign);
  const skyJupiter = sky.bodies.jupiter;
  const skyJupiterHouse = getHouseFromMoon(skyJupiter.sign, moonSign);
  const skyMars = sky.bodies.mars;
  const skyMarsHouse = getHouseFromMoon(skyMars.sign, moonSign);
  const skyVenus = sky.bodies.venus;
  const skyVenusHouse = getHouseFromMoon(skyVenus.sign, moonSign);
  const skyMercury = sky.bodies.mercury;
  const skyMercuryHouse = getHouseFromMoon(skyMercury.sign, moonSign);

  const saturnNextSign = getNextSignName(skySaturn.sign);
  const saturnNextHouse = getHouseFromMoon(saturnNextSign, moonSign);
  const saturnShiftEta = estimateSignShiftTimeline(skySaturn.degrees_in_sign, 0.033);

  const jupiterNextSign = getNextSignName(skyJupiter.sign);
  const jupiterNextHouse = getHouseFromMoon(jupiterNextSign, moonSign);
  const jupiterShiftEta = estimateSignShiftTimeline(skyJupiter.degrees_in_sign, 0.083);

  const marsNextSign = getNextSignName(skyMars.sign);
  const marsShiftEta = estimateSignShiftTimeline(skyMars.degrees_in_sign, 0.52);

  const venusNextSign = getNextSignName(skyVenus.sign);
  const venusShiftEta = estimateSignShiftTimeline(skyVenus.degrees_in_sign, 1.15);

  const mercuryNextSign = getNextSignName(skyMercury.sign);
  const mercuryShiftEta = estimateSignShiftTimeline(skyMercury.degrees_in_sign, 1.35);

  const love =
    `Venus (Shukra) sets your dating & attraction vibe, sitting natally in ${venus.sign} (House ${venusHouse}) alongside Mars in House ${marsHouse}. ` +
    `Right now, transiting Venus at ${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign} activates House ${skyVenusHouse} from your Moon${
      skyVenus.retrograde ? ' (retrograde — watch out for mixed signals or exes resurfacing)' : ' — green-flag energy for honest convos and deeper chemistry'
    }. ` +
    `When Venus moves into ${venusNextSign} in ${venusShiftEta}, relationship clarity and romantic momentum pick up.`;

  const career =
    `Sun (Surya, House ${sunHouse}) drives your main-character ambition, while Mercury (Budha, House ${mercuryHouse}) sharpens focus, study, and side-hustle execution. ` +
    `Today, transiting Mercury at ${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign} lights up House ${skyMercuryHouse}${
      skyMercury.retrograde ? ' (retrograde — double-check DMs, deadlines, and contracts)' : ' — prime time to pitch ideas, network, or ship creative work'
    }. ` +
    `A fresh focus shift arrives when Mercury enters ${mercuryNextSign} in ${mercuryShiftEta}.`;

  const health =
    `Mars (Mangal) fuels physical stamina while your Moon (${moonSign}, ${
      moon.nakshatra ?? 'Sidereal'
    } Pada ${moon.pada ?? 1}) governs sleep and your social battery. ` +
    `Currently, transiting Mars is at ${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign} in House ${skyMarsHouse}${
      skyMars.retrograde ? ' (retrograde — protect your peace and skip burnout)' : ''
    }, alongside Natal Sun in ${sun.sign}. ` +
    `As Mars moves into ${marsNextSign} in ${marsShiftEta}, physical energy stabilizes and your social battery recharges.`;

  const wealth =
    `Jupiter (Guru) governs long-term growth and big breaks, while Venus (Shukra) rules comfort and cash flow. ` +
    `Your natal Jupiter sits in ${jupiter.sign} (House ${jupiterHouse}) and Venus in ${venus.sign} (House ${venusHouse}). ` +
    `Today, transiting Jupiter at ${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign} activates House ${skyJupiterHouse} from your Moon, favoring smart budgeting and high-ROI skills. ` +
    `When Jupiter shifts into ${jupiterNextSign} (House ${jupiterNextHouse}) in ${jupiterShiftEta}, new financial momentum and opportunities open up.`;

  const obstacles =
    `Saturn (Shani) brings karma checks and plot twists that test your patience before leveling you up. ` +
    `Currently, Saturn is at ${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign} in House ${saturnTransitHouse} from your Moon` +
    `${skySaturn.retrograde ? ' (retrograde, bringing old pending tasks back for closure)' : ''}` +
    `${sadeSatiActive ? ' — an active Sade Sati phase that rewards boundaries and steady pacing.' : '.'} ` +
    `Saturn moves into ${saturnNextSign} (House ${saturnNextHouse}) in ${saturnShiftEta}, clearing slow-moving friction and unlocking your next chapter.`;

  return {
    timeKnown,
    displayTime,
    rashi: moonSign,
    nakshatra: moon.nakshatra ?? 'Sidereal',
    pada: moon.pada ?? 1,
    suryaSign: sun.sign,
    houses,
    westernHouses,
    westernSunSign,
    westernMoonSign,
    doshas,
    activeDoshaCount,
    love,
    career,
    health,
    wealth,
    obstacles,
  };
}
