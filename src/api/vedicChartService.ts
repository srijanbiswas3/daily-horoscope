import AsyncStorage from '@react-native-async-storage/async-storage';
import { toBirthUtcIso } from '../utils/birthTime';
import { toLocalIsoDate } from '../utils/date';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';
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
  avgDegPerDay: number,
  language: 'en' | 'hi' | 'es' | 'fr' = 'en'
): string {
  const remainingDeg = Math.max(0.5, 30 - degreesInSign);
  const days = Math.round(remainingDeg / avgDegPerDay);
  if (days >= 45) {
    const months = Math.max(1, Math.round(days / 30));
    if (language === 'hi') return `लगभग ${months} माह में`;
    if (language === 'es') return `~${months} mes${months > 1 ? 'es' : ''}`;
    if (language === 'fr') return `~${months} mois`;
    return `~${months} month${months > 1 ? 's' : ''}`;
  }
  if (language === 'hi') return `लगभग ${days} दिन में`;
  if (language === 'es') return `~${days} día${days > 1 ? 's' : ''}`;
  if (language === 'fr') return `~${days} jour${days > 1 ? 's' : ''}`;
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

  const res = await fetchWithTimeout(
    `${PLANETARY_URL}?${params.toString()}`,
    { headers: { Accept: 'application/json' } },
    TIMEOUT_MS,
    'Vedic chart request timed out'
  );
  if (!res.ok) throw new Error(`Vedic planetary API error (${res.status})`);
  return (await res.json()) as SiderealResponse;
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
  options: {
    includePremiumInsights?: boolean;
    language?: 'en' | 'hi' | 'es' | 'fr';
  } = {}
): Promise<VedicInsights> {
  const { isoUtc, timeKnown, displayTime } = toBirthUtcIso(dobIso, rawBirthTime);
  const includePremium = options.includePremiumInsights ?? false;
  const language = options.language ?? 'en';

  const [natal, tropicalNatal, liveSky] = await Promise.all([
    getCachedNatalSidereal(isoUtc),
    getCachedOrFetchNatal(isoUtc).catch(() => null),
    getCachedSkySidereal().catch(() => null),
  ]);
  const sky = liveSky ?? (await getCachedNatalSidereal(new Date().toISOString()));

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
  const skySaturn = sky.bodies.saturn;
  const saturnTransitHouse = getHouseFromMoon(skySaturn.sign, moonSign);
  const sadeSatiActive = [12, 1, 2].includes(saturnTransitHouse);

  const activeDoshaCount =
    Number(mangalPresent) + Number(kaalSarpPresent) + Number(sadeSatiActive);

  const mangalDosha: DoshaCheck = {
    name: 'Mangal Dosha',
    present: mangalPresent,
    summary:
      language === 'hi'
        ? mangalPresent
          ? `सक्रिय — जन्म कुंडली में Mars (${mars.sign}) आपके Moon से भाव ${marsHouse} में स्थित है।`
          : `सक्रिय नहीं — जन्म कुंडली में Mars (${mars.sign}) आपके Moon से भाव ${marsHouse} में स्थित है।`
        : language === 'es'
        ? mangalPresent
          ? `Presente — Mars natal (${mars.sign}) está en la Casa ${marsHouse} desde tu Moon.`
          : `Ausente — Mars natal (${mars.sign}) está en la Casa ${marsHouse} desde tu Moon.`
        : language === 'fr'
        ? mangalPresent
          ? `Présent — Mars natal (${mars.sign}) se trouve en Maison ${marsHouse} depuis votre Moon.`
          : `Absent — Mars natal (${mars.sign}) se trouve en Maison ${marsHouse} depuis votre Moon.`
        : mangalPresent
        ? `Present — Natal Mars (${mars.sign}) sits in House ${marsHouse} from your Moon.`
        : `Not present — Natal Mars (${mars.sign}) sits in House ${marsHouse} from your Moon.`,
  };

  const doshas: DoshaCheck[] = [
    mangalDosha,
    {
      name: 'Kaal Sarp Dosha',
      present: kaalSarpPresent,
      summary:
        language === 'hi'
          ? kaalSarpPresent
            ? `सक्रिय — सभी मुख्य ग्रह Rahu (${rahu.sign}) और Ketu के अक्ष के बीच स्थित हैं।`
            : `सक्रिय नहीं — ग्रह Rahu–Ketu अक्ष के बाहर संतुलित स्थिति में हैं।`
          : language === 'es'
          ? kaalSarpPresent
            ? `Presente — Todos los planetas clásicos están entre Rahu (${rahu.sign}) y Ketu.`
            : `Ausente — Los planetas están equilibrados fuera del eje Rahu–Ketu.`
          : language === 'fr'
          ? kaalSarpPresent
            ? `Présent — Toutes les planètes classiques se situent entre Rahu (${rahu.sign}) et Ketu.`
            : `Absent — Les planètes sont équilibrées hors de l’axe Rahu–Ketu.`
          : kaalSarpPresent
          ? `Present — All classical grahas sit between Rahu (${rahu.sign}) and Ketu.`
          : `Not present — Grahas are balanced outside the Rahu–Ketu axis.`,
    },
    {
      name: 'Shani Sade Sati',
      present: sadeSatiActive,
      summary:
        language === 'hi'
          ? sadeSatiActive
            ? `सक्रिय — आज के Saturn (${skySaturn.sign}) आपके Moon से भाव ${saturnTransitHouse} में गोचर कर रहे हैं।`
            : `सक्रिय नहीं — आज के Saturn (${skySaturn.sign}) आपके Moon से भाव ${saturnTransitHouse} में हैं।`
          : language === 'es'
          ? sadeSatiActive
            ? `Activo — Saturn actual (${skySaturn.sign}) transita la Casa ${saturnTransitHouse} desde tu Moon.`
            : `Inactivo — Saturn actual (${skySaturn.sign}) está en la Casa ${saturnTransitHouse} desde tu Moon.`
          : language === 'fr'
          ? sadeSatiActive
            ? `Actif — Saturn actuel (${skySaturn.sign}) transite la Maison ${saturnTransitHouse} depuis votre Moon.`
            : `Inactif — Saturn actuel (${skySaturn.sign}) est en Maison ${saturnTransitHouse} depuis votre Moon.`
          : sadeSatiActive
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
  const saturnShiftEta = estimateSignShiftTimeline(skySaturn.degrees_in_sign, 0.033, language);

  const jupiterNextSign = getNextSignName(skyJupiter.sign);
  const jupiterNextHouse = getHouseFromMoon(jupiterNextSign, moonSign);
  const jupiterShiftEta = estimateSignShiftTimeline(skyJupiter.degrees_in_sign, 0.083, language);

  const marsNextSign = getNextSignName(skyMars.sign);
  const marsShiftEta = estimateSignShiftTimeline(skyMars.degrees_in_sign, 0.52, language);

  const venusNextSign = getNextSignName(skyVenus.sign);
  const venusShiftEta = estimateSignShiftTimeline(skyVenus.degrees_in_sign, 1.15, language);

  const mercuryNextSign = getNextSignName(skyMercury.sign);
  const mercuryShiftEta = estimateSignShiftTimeline(skyMercury.degrees_in_sign, 1.35, language);

  const love =
    language === 'hi'
      ? `Venus (शुक्र) आपके प्रेम और आकर्षण का कारक है, जो जन्म कुंडली में ${venus.sign} (भाव ${venusHouse}) में और Mars भाव ${marsHouse} में है। अभी गोचर Venus (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) आपके Moon से भाव ${skyVenusHouse} को सक्रिय कर रहा है${
          skyVenus.retrograde ? ' (वक्री — पुराने रिश्तों या भ्रम से सावधान रहें)' : ' — सच्ची बातचीत और गहरे जुड़ाव के लिए सकारात्मक समय'
        }। ${venusShiftEta} जब Venus ${venusNextSign} में प्रवेश करेगा, तो रिश्तों में स्पष्टता बढ़ेगी।`
      : language === 'es'
      ? `Venus marca tu vibra de amor y atracción desde ${venus.sign} (Casa ${venusHouse}), junto a Mars en la Casa ${marsHouse}. Hoy Venus en tránsito (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) activa tu Casa ${skyVenusHouse} desde Moon${
          skyVenus.retrograde ? ' (retrógrado — cuidado con señales mixtas o ex)' : ' — buena energía para conversaciones honestas y química real'
        }. Cuando Venus pase a ${venusNextSign} en ${venusShiftEta}, crecerá la claridad sentimental.`
      : language === 'fr'
      ? `Venus régit votre charme depuis ${venus.sign} (Maison ${venusHouse}) avec Mars en Maison ${marsHouse}. Actuellement, Venus (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) active la Maison ${skyVenusHouse} depuis votre Moon${
          skyVenus.retrograde ? ' (rétrograde — attention aux signaux mixtes)' : ' — belle énergie pour des échanges sincères et complices'
        }. Quand Venus entrera en ${venusNextSign} dans ${venusShiftEta}, la clarté amoureuse s’intensifiera.`
      : `Venus (Shukra) sets your dating & attraction vibe, sitting natally in ${venus.sign} (House ${venusHouse}) alongside Mars in House ${marsHouse}. Right now, transiting Venus at ${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign} activates House ${skyVenusHouse} from your Moon${
          skyVenus.retrograde ? ' (retrograde — watch out for mixed signals or exes resurfacing)' : ' — green-flag energy for honest convos and deeper chemistry'
        }. When Venus moves into ${venusNextSign} in ${venusShiftEta}, relationship clarity and romantic momentum pick up.`;

  const career =
    language === 'hi'
      ? `Sun (भाव ${sunHouse}) आपकी महत्वाकांक्षा को ऊर्जा देता है, जबकि Mercury (${mercuryHouse}वाँ भाव) फोकस, अध्ययन और काम की गति बढ़ाता है। आज गोचर Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) भाव ${skyMercuryHouse} को सक्रिय कर रहा है${
          skyMercury.retrograde ? ' (वक्री — संदेश, डेडलाइन और समझौतों को दोबारा जांचें)' : ' — नए विचार साझा करने, नेटवर्किंग और काम आगे बढ़ाने का उत्तम समय'
        }। ${mercuryShiftEta} जब Mercury ${mercuryNextSign} में जाएगा, करियर में नई स्पष्टता आएगी।`
      : language === 'es'
      ? `Sun (Casa ${sunHouse}) impulsa tu ambición mientras Mercury (Casa ${mercuryHouse}) afina tu enfoque y ejecución. Hoy Mercury en tránsito (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) ilumina la Casa ${skyMercuryHouse}${
          skyMercury.retrograde ? ' (retrógrado — revisa mensajes y fechas límite dos veces)' : ' — buen momento para presentar ideas y avanzar proyectos'
        }. Habrá un nuevo impulso cuando Mercury entre en ${mercuryNextSign} en ${mercuryShiftEta}.`
      : language === 'fr'
      ? `Sun (Maison ${sunHouse}) porte votre ambition tandis que Mercury (Maison ${mercuryHouse}) aiguise votre concentration. Aujourd’hui Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) éclaire la Maison ${skyMercuryHouse}${
          skyMercury.retrograde ? ' (rétrograde — relisez vos messages et échéances)' : ' — moment idéal pour proposer des idées et avancer vos projets'
        }. Un nouvel élan arrivera quand Mercury passera en ${mercuryNextSign} dans ${mercuryShiftEta}.`
      : `Sun (Surya, House ${sunHouse}) drives your main-character ambition, while Mercury (Budha, House ${mercuryHouse}) sharpens focus, study, and side-hustle execution. Today, transiting Mercury at ${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign} lights up House ${skyMercuryHouse}${
          skyMercury.retrograde ? ' (retrograde — double-check DMs, deadlines, and contracts)' : ' — prime time to pitch ideas, network, or ship creative work'
        }. A fresh focus shift arrives when Mercury enters ${mercuryNextSign} in ${mercuryShiftEta}.`;

  if (!includePremium) {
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
      doshas: [mangalDosha],
      activeDoshaCount,
      love,
      career,
      health: '',
      wealth: '',
      obstacles: '',
    };
  }

  const health =
    language === 'hi'
      ? `Mars (मंगल) शारीरिक ऊर्जा देता है और आपका Moon (${moonSign}, ${moon.nakshatra ?? 'Sidereal'} Pada ${moon.pada ?? 1}) नींद व मानसिक शांति का कारक है। अभी गोचर Mars (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) भाव ${skyMarsHouse} में है${
          skyMars.retrograde ? ' (वक्री — थकान से बचें और आराम को प्राथमिकता दें)' : ''
        }। ${marsShiftEta} जब Mars ${marsNextSign} में जाएगा, शारीरिक ऊर्जा और संतुलन बेहतर होगा।`
      : language === 'es'
      ? `Mars impulsa tu resistencia física y tu Moon (${moonSign}, Pada ${moon.pada ?? 1}) regula el descanso y tu batería social. Mars en tránsito (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) está en la Casa ${skyMarsHouse}${
          skyMars.retrograde ? ' (retrógrado — cuida tu descanso y evita el agotamiento)' : ''
        }. Al entrar Mars en ${marsNextSign} en ${marsShiftEta}, tu vitalidad se estabilizará.`
      : language === 'fr'
      ? `Mars nourrit votre vitalité physique et votre Moon (${moonSign}, Pada ${moon.pada ?? 1}) régit le sommeil et l’énergie sociale. Mars (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) se trouve en Maison ${skyMarsHouse}${
          skyMars.retrograde ? ' (rétrograde — protégez votre énergie et évitez le surmenage)' : ''
        }. Quand Mars entrera en ${marsNextSign} dans ${marsShiftEta}, votre tonus se stabilisera.`
      : `Mars (Mangal) fuels physical stamina while your Moon (${moonSign}, ${
          moon.nakshatra ?? 'Sidereal'
        } Pada ${moon.pada ?? 1}) governs sleep and your social battery. Currently, transiting Mars is at ${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign} in House ${skyMarsHouse}${
          skyMars.retrograde ? ' (retrograde — protect your peace and skip burnout)' : ''
        }, alongside Natal Sun in ${sun.sign}. As Mars moves into ${marsNextSign} in ${marsShiftEta}, physical energy stabilizes and your social battery recharges.`;

  const wealth =
    language === 'hi'
      ? `Jupiter (बृहस्पति) दीर्घकालिक समृद्धि और अवसरों का कारक है, जबकि Venus धन प्रवाह को दर्शाता है। जन्म कुंडली में Jupiter ${jupiter.sign} (भाव ${jupiterHouse}) और Venus ${venus.sign} (भाव ${venusHouse}) में हैं। आज गोचर Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) भाव ${skyJupiterHouse} में रहकर सही निवेश और कौशल विकास में मदद कर रहा है। ${jupiterShiftEta} जब Jupiter ${jupiterNextSign} (भाव ${jupiterNextHouse}) में प्रवेश करेगा, नए आर्थिक अवसर खुलेंगे।`
      : language === 'es'
      ? `Jupiter rige el crecimiento a largo plazo y Venus el flujo de dinero. Tu Jupiter natal está en ${jupiter.sign} (Casa ${jupiterHouse}) y Venus en ${venus.sign} (Casa ${venusHouse}). Hoy Jupiter en tránsito (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) activa la Casa ${skyJupiterHouse}, favoreciendo el ahorro y decisiones inteligentes. En ${jupiterShiftEta}, cuando Jupiter pase a ${jupiterNextSign}, llegarán nuevas oportunidades.`
      : language === 'fr'
      ? `Jupiter gouverne l’expansion durable et Venus la fluidité financière. Votre Jupiter natal est en ${jupiter.sign} (Maison ${jupiterHouse}) et Venus en ${venus.sign} (Maison ${venusHouse}). Aujourd’hui Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) active la Maison ${skyJupiterHouse}, favorisant une gestion avisée. Dans ${jupiterShiftEta}, son passage en ${jupiterNextSign} ouvrira de nouvelles opportunités.`
      : `Jupiter (Guru) governs long-term growth and big breaks, while Venus (Shukra) rules comfort and cash flow. Your natal Jupiter sits in ${jupiter.sign} (House ${jupiterHouse}) and Venus in ${venus.sign} (House ${venusHouse}). Today, transiting Jupiter at ${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign} activates House ${skyJupiterHouse} from your Moon, favoring smart budgeting and high-ROI skills. When Jupiter shifts into ${jupiterNextSign} (House ${jupiterNextHouse}) in ${jupiterShiftEta}, new financial momentum and opportunities open up.`;

  const obstacles =
    language === 'hi'
      ? `Saturn (शनि) धैर्य और अनुशासन की परीक्षा लेकर जीवन में स्थिरता लाता है। अभी Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) आपके Moon से भाव ${saturnTransitHouse} में है${
          skySaturn.retrograde ? ' (वक्री — अधूरे कार्यों को पूरा करने का समय)' : ''
        }${sadeSatiActive ? ' — सक्रिय Sade Sati चरण, जिसमें धैर्य और स्पष्ट सीमाएं लाभदायक रहेंगी।' : '।'} ${saturnShiftEta} जब Saturn ${saturnNextSign} (भाव ${saturnNextHouse}) में जाएगा, पुरानी बाधाएं धीरे-धीरे दूर होंगी।`
      : language === 'es'
      ? `Saturn trae pruebas de paciencia que fortalecen tu base antes de recompensarte. Hoy Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) transita la Casa ${saturnTransitHouse} desde Moon${
          skySaturn.retrograde ? ' (retrógrado, trayendo asuntos pendientes para cerrarlos)' : ''
        }${sadeSatiActive ? ' — una fase Sade Sati activa que premia la constancia.' : '.'} Cuando Saturn entre en ${saturnNextSign} en ${saturnShiftEta}, se despejarán los bloqueos lentos.`
      : language === 'fr'
      ? `Saturn apporte des défis de patience qui consolident votre parcours. Actuellement Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) traverse la Maison ${saturnTransitHouse} depuis votre Moon${
          skySaturn.retrograde ? ' (rétrograde, ramenant d’anciens dossiers à clôturer)' : ''
        }${sadeSatiActive ? ' — une phase Sade Sati active qui récompense la rigueur.' : '.'} Son entrée en ${saturnNextSign} dans ${saturnShiftEta} lèvera les blocages.`
      : `Saturn (Shani) brings karma checks and plot twists that test your patience before leveling you up. Currently, Saturn is at ${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign} in House ${saturnTransitHouse} from your Moon${
          skySaturn.retrograde ? ' (retrograde, bringing old pending tasks back for closure)' : ''
        }${sadeSatiActive ? ' — an active Sade Sati phase that rewards boundaries and steady pacing.' : '.'} Saturn moves into ${saturnNextSign} (House ${saturnNextHouse}) in ${saturnShiftEta}, clearing slow-moving friction and unlocking your next chapter.`;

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
