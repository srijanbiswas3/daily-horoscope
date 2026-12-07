import AsyncStorage from '@react-native-async-storage/async-storage';
import { toBirthUtcIso } from '../utils/birthTime';
import { toLocalIsoDate } from '../utils/date';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';

import type { AstrologySystem } from '../context/AstrologyContext';

const PLANETARY_URL = 'https://freehoroscopeapi.com/api/v1/planetary-positions';
const NATAL_CACHE_PREFIX = 'natal_positions_v1:';
const SKY_CACHE_PREFIX = 'sky_positions_v1:';
const VEDIC_NATAL_CACHE_PREFIX = 'natal_positions_sidereal_v1:';
const VEDIC_SKY_CACHE_PREFIX = 'sky_positions_sidereal_v1:';
const TIMEOUT_MS = 8000;

export interface PlanetBody {
  sign: string;
  degrees_in_sign: number;
  longitude: number;
  retrograde: boolean;
}

export interface PlanetaryPositionsResponse {
  datetime: string;
  zodiac: string;
  bodies: Record<string, PlanetBody>;
}

export interface TransitAspect {
  transitPlanet: string;
  aspectName: string;
  natalPlanet: string;
  orb: number;
  summary: string;
}

export interface PersonalizedChartData {
  timeKnown: boolean;
  displayTime: string;
  natal: {
    sun: PlanetBody;
    moon: PlanetBody;
    mercury: PlanetBody;
    venus: PlanetBody;
    mars: PlanetBody;
  };
  todaySky: {
    moon: PlanetBody;
    retrogrades: string[];
  };
  activeTransits: TransitAspect[];
}

const ASPECT_DEFINITIONS = [
  { name: 'conjunction', angle: 0, maxOrb: 6 },
  { name: 'sextile', angle: 60, maxOrb: 4 },
  { name: 'square', angle: 90, maxOrb: 5 },
  { name: 'trine', angle: 120, maxOrb: 5 },
  { name: 'opposition', angle: 180, maxOrb: 6 },
] as const;

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function angularSeparation(lonA: number, lonB: number): number {
  const diff = Math.abs(lonA - lonB) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export function computeTransitAspects(
  skyBodies: Record<string, PlanetBody>,
  natalBodies: Record<string, PlanetBody>
): TransitAspect[] {
  const transitKeys = ['moon', 'sun', 'mercury', 'venus', 'mars'];
  const natalKeys = ['sun', 'moon', 'mercury', 'venus', 'mars'];
  const found: TransitAspect[] = [];

  for (const tKey of transitKeys) {
    const tBody = skyBodies[tKey];
    if (!tBody) continue;

    for (const nKey of natalKeys) {
      const nBody = natalBodies[nKey];
      if (!nBody) continue;

      const sep = angularSeparation(tBody.longitude, nBody.longitude);
      for (const aspect of ASPECT_DEFINITIONS) {
        const orb = Math.abs(sep - aspect.angle);
        if (orb <= aspect.maxOrb) {
          found.push({
            transitPlanet: capitalize(tKey),
            aspectName: aspect.name,
            natalPlanet: capitalize(nKey),
            orb: Number(orb.toFixed(1)),
            summary: `Today's ${capitalize(tKey)} (${tBody.sign}) ${aspect.name} your natal ${capitalize(nKey)} (${nBody.sign})`,
          });
          break;
        }
      }
    }
  }

  return found.sort((a, b) => a.orb - b.orb).slice(0, 4);
}

async function fetchPositions(
  datetimeIso?: string,
  system: AstrologySystem = 'western'
): Promise<PlanetaryPositionsResponse> {
  const params = new URLSearchParams(
    system === 'vedic'
      ? { zodiac: 'sidereal', ayanamsa: 'lahiri' }
      : { zodiac: 'tropical' }
  );
  if (datetimeIso) {
    params.set('datetime', datetimeIso);
  }

  const res = await fetchWithTimeout(
    `${PLANETARY_URL}?${params.toString()}`,
    { headers: { Accept: 'application/json' } },
    TIMEOUT_MS,
    'Planetary positions request timed out'
  );
  if (!res.ok) {
    throw new Error(`Planetary API error (${res.status})`);
  }
  return (await res.json()) as PlanetaryPositionsResponse;
}

export async function getCachedOrFetchNatal(
  birthIsoUtc: string,
  system: AstrologySystem = 'western'
): Promise<PlanetaryPositionsResponse> {
  const prefix = system === 'vedic' ? VEDIC_NATAL_CACHE_PREFIX : NATAL_CACHE_PREFIX;
  const key = `${prefix}${birthIsoUtc}`;
  try {
    const cached = await AsyncStorage.getItem(key);
    if (cached) {
      return JSON.parse(cached) as PlanetaryPositionsResponse;
    }
  } catch {
    // Ignore corrupt cache
  }
  const fresh = await fetchPositions(birthIsoUtc, system);
  try {
    await AsyncStorage.setItem(key, JSON.stringify(fresh));
  } catch {
    // Ignore cache write errors
  }
  return fresh;
}

async function getCachedOrFetchTodaySky(
  system: AstrologySystem = 'western'
): Promise<PlanetaryPositionsResponse> {
  const prefix = system === 'vedic' ? VEDIC_SKY_CACHE_PREFIX : SKY_CACHE_PREFIX;
  const todayKey = `${prefix}${toLocalIsoDate(new Date())}`;
  try {
    const cached = await AsyncStorage.getItem(todayKey);
    if (cached) {
      return JSON.parse(cached) as PlanetaryPositionsResponse;
    }
  } catch {
    // Ignore corrupt cache
  }
  const fresh = await fetchPositions(undefined, system);
  try {
    await AsyncStorage.setItem(todayKey, JSON.stringify(fresh));
  } catch {
    // Ignore cache write errors
  }
  return fresh;
}

/**
 * Fetches real JPL DE421 natal planetary placements for (dob, birthTime)
 * and today's sky transits from FreeHoroscopeAPI in either Tropical (Western)
 * or Sidereal Lahiri (Vedic) zodiac.
 */
export async function getPersonalizedChartData(
  dobIso: string,
  rawBirthTime?: string,
  system: AstrologySystem = 'western'
): Promise<PersonalizedChartData> {
  const { isoUtc, timeKnown, displayTime } = toBirthUtcIso(dobIso, rawBirthTime);
  const [natalRes, skyRes] = await Promise.all([
    getCachedOrFetchNatal(isoUtc, system),
    getCachedOrFetchTodaySky(system),
  ]);

  const retrogrades = Object.entries(skyRes.bodies)
    .filter(([key, body]) => key !== 'rahu' && key !== 'ketu' && body.retrograde)
    .map(([key]) => capitalize(key));

  return {
    timeKnown,
    displayTime,
    natal: {
      sun: natalRes.bodies.sun,
      moon: natalRes.bodies.moon,
      mercury: natalRes.bodies.mercury,
      venus: natalRes.bodies.venus,
      mars: natalRes.bodies.mars,
    },
    todaySky: {
      moon: skyRes.bodies.moon,
      retrogrades,
    },
    activeTransits: computeTransitAspects(skyRes.bodies, natalRes.bodies),
  };
}
