export type VargaChartId = 'D1' | 'D4' | 'D7' | 'D9' | 'D10' | 'D12';

export interface VargaChartMeta {
  id: VargaChartId;
  shortName: string;
  sanskritName: string;
  purpose: string;
}

export const VARGA_CHARTS: readonly VargaChartMeta[] = [
  {
    id: 'D1',
    shortName: 'D1',
    sanskritName: 'Rashi',
    purpose: 'Core life path, personality & overall chart',
  },
  {
    id: 'D4',
    shortName: 'D4',
    sanskritName: 'Chaturthamsa',
    purpose: 'Home, property, assets & peace of mind',
  },
  {
    id: 'D7',
    shortName: 'D7',
    sanskritName: 'Saptamsa',
    purpose: 'Creativity, children & long-term legacy',
  },
  {
    id: 'D9',
    shortName: 'D9',
    sanskritName: 'Navamsa',
    purpose: 'Marriage, partnerships & inner strength',
  },
  {
    id: 'D10',
    shortName: 'D10',
    sanskritName: 'Dashamsa',
    purpose: 'Career, status, authority & public life',
  },
  {
    id: 'D12',
    shortName: 'D12',
    sanskritName: 'Dwadashamsa',
    purpose: 'Parents, lineage & family roots',
  },
] as const;

export const VARGA_CHART_IDS: readonly VargaChartId[] = VARGA_CHARTS.map((c) => c.id);

export const VARGA_SIGNS = [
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

export interface VargaHouse {
  houseNumber: number;
  sign: string;
  rashiNumber?: number; // 1 = Aries .. 12 = Pisces
  planets: string[];
}

export interface VargaBodyInput {
  longitude: number;
  retrograde?: boolean;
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

function normalizeLon(longitude: number): number {
  const m = longitude % 360;
  return m < 0 ? m + 360 : m;
}

/**
 * Computes the Parashara divisional sign index (0=Aries .. 11=Pisces)
 * from a planet's sidereal longitude (0..360°).
 */
export function computeVargaSignIndex(
  longitude: number,
  chartId: VargaChartId
): number {
  const lon = normalizeLon(longitude);
  const signIdx = Math.floor(lon / 30) % 12;
  const deg = lon - signIdx * 30;
  const isOddSign = signIdx % 2 === 0; // Aries(0)=1st(odd), Taurus(1)=2nd(even)...

  switch (chartId) {
    case 'D1':
      return signIdx;
    case 'D4': {
      const part = Math.floor(deg / 7.5); // 0..3
      return (signIdx + part * 3) % 12;
    }
    case 'D7': {
      const part = Math.floor(deg / (30 / 7)); // 0..6
      return isOddSign ? (signIdx + part) % 12 : (signIdx + 6 + part) % 12;
    }
    case 'D9': {
      const part = Math.floor(deg / (30 / 9)); // 0..8
      return (signIdx * 9 + part) % 12;
    }
    case 'D10': {
      const part = Math.floor(deg / 3); // 0..9
      return isOddSign ? (signIdx + part) % 12 : (signIdx + 8 + part) % 12;
    }
    case 'D12': {
      const part = Math.floor(deg / 2.5); // 0..11
      return (signIdx + part) % 12;
    }
  }
}

/**
 * Builds a 12-house North-Indian divisional chart.
 * Anchors House 1 to the Lagna (Ascendant) varga sign when `anchorLongitude` is provided;
 * otherwise falls back to Chandra Kundli (Moon's varga sign).
 */
export function buildDivisionalChart(
  bodies: Record<string, VargaBodyInput | undefined>,
  chartId: VargaChartId,
  anchorLongitude?: number
): VargaHouse[] {
  const anchorLon =
    typeof anchorLongitude === 'number' && Number.isFinite(anchorLongitude)
      ? anchorLongitude
      : bodies.moon?.longitude;
  const anchorVargaIdx =
    typeof anchorLon === 'number' && Number.isFinite(anchorLon)
      ? computeVargaSignIndex(anchorLon, chartId)
      : 0;

  const houses: VargaHouse[] = Array.from({ length: 12 }, (_, i) => {
    const signIdx = (anchorVargaIdx + i) % 12;
    return {
      houseNumber: i + 1,
      sign: VARGA_SIGNS[signIdx],
      rashiNumber: signIdx + 1,
      planets: [],
    };
  });

  if (typeof anchorLongitude === 'number' && Number.isFinite(anchorLongitude)) {
    houses[0].planets.push('Lg');
  }

  for (const [key, code] of Object.entries(SHORT_CODES)) {
    const body = bodies[key];
    if (!body || typeof body.longitude !== 'number' || !Number.isFinite(body.longitude)) {
      continue;
    }
    const pSignIdx = computeVargaSignIndex(body.longitude, chartId);
    const houseNum = ((pSignIdx - anchorVargaIdx + 12) % 12) + 1;
    houses[houseNum - 1].planets.push(body.retrograde ? `${code}(R)` : code);
  }

  return houses;
}

export function buildAllDivisionalCharts(
  bodies: Record<string, VargaBodyInput | undefined>,
  anchorLongitude?: number
): Record<VargaChartId, VargaHouse[]> {
  return {
    D1: buildDivisionalChart(bodies, 'D1', anchorLongitude),
    D4: buildDivisionalChart(bodies, 'D4', anchorLongitude),
    D7: buildDivisionalChart(bodies, 'D7', anchorLongitude),
    D9: buildDivisionalChart(bodies, 'D9', anchorLongitude),
    D10: buildDivisionalChart(bodies, 'D10', anchorLongitude),
    D12: buildDivisionalChart(bodies, 'D12', anchorLongitude),
  };
}
