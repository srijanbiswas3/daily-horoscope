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
  language: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu' = 'en'
): string {
  const remainingDeg = Math.max(0.5, 30 - degreesInSign);
  const days = Math.round(remainingDeg / avgDegPerDay);
  if (days >= 45) {
    const months = Math.max(1, Math.round(days / 30));
    if (language === 'hi') return `लगभग ${months} माह में`;
    if (language === 'bn') return `প্রায় ${months} মাসে`;
    if (language === 'mr') return `सुमारे ${months} महिन्यांत`;
    if (language === 'ta') return `சுமார் ${months} மாதங்களில்`;
    if (language === 'gu') return `લગભગ ${months} મહિનામાં`;
    return `~${months} month${months > 1 ? 's' : ''}`;
  }
  if (language === 'hi') return `लगभग ${days} दिन में`;
  if (language === 'bn') return `প্রায় ${days} দিনে`;
  if (language === 'mr') return `सुमारे ${days} दिवसांत`;
  if (language === 'ta') return `சுமார் ${days} நாட்களில்`;
  if (language === 'gu') return `લગભગ ${days} દિવસમાં`;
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
    language?: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';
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
        : language === 'bn'
        ? mangalPresent
          ? `সক্রিয় — জন্ম কুষ্ঠিতে Mars (${mars.sign}) আপনার Moon থেকে ভাব ${marsHouse}-এ আছে।`
          : `সক্রিয় নয় — জন্ম কুষ্ঠিতে Mars (${mars.sign}) আপনার Moon থেকে ভাব ${marsHouse}-এ আছে।`
        : language === 'mr'
        ? mangalPresent
          ? `सक्रिय — जन्म कुंडलीत Mars (${mars.sign}) तुमच्या Moon पासून भाव ${marsHouse} मध्ये आहे.`
          : `सक्रिय नाही — जन्म कुंडलीत Mars (${mars.sign}) तुमच्या Moon पासून भाव ${marsHouse} मध्ये आहे.`
        : language === 'ta'
        ? mangalPresent
          ? `உள்ளது — பிறப்பு ஜாதகத்தில் Mars (${mars.sign}) உங்கள் Moon-இலிருந்து பாவம் ${marsHouse}-இல் உள்ளது.`
          : `இல்லை — பிறப்பு ஜாதகத்தில் Mars (${mars.sign}) உங்கள் Moon-இலிருந்து பாவம் ${marsHouse}-இல் உள்ளது.`
        : language === 'gu'
        ? mangalPresent
          ? `સક્રિય — જન્મ કુંડળીમાં Mars (${mars.sign}) તમારા Moon થી ભાવ ${marsHouse} માં છે.`
          : `સક્રિય નથી — જન્મ કુંડળીમાં Mars (${mars.sign}) તમારા Moon થી ભાવ ${marsHouse} માં છે.`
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
          : language === 'bn'
          ? kaalSarpPresent
            ? `সক্রিয় — সব প্রধান গ্রহ Rahu (${rahu.sign}) ও Ketu অক্ষের মধ্যে আছে।`
            : `সক্রিয় নয় — গ্রহগুলো Rahu–Ketu অক্ষের বাইরে ভারসাম্যপূর্ণ।`
          : language === 'mr'
          ? kaalSarpPresent
            ? `सक्रिय — सर्व मुख्य ग्रह Rahu (${rahu.sign}) आणि Ketu अक्षाच्या मध्ये आहेत.`
            : `सक्रिय नाही — ग्रह Rahu–Ketu अक्षाबाहेर संतुलित आहेत.`
          : language === 'ta'
          ? kaalSarpPresent
            ? `உள்ளது — அனைத்து முக்கிய கிரகங்களும் Rahu (${rahu.sign}) மற்றும் Ketu அச்சுக்குள் உள்ளன.`
            : `இல்லை — கிரகங்கள் Rahu–Ketu அச்சுக்கு வெளியே சமநிலையில் உள்ளன.`
          : language === 'gu'
          ? kaalSarpPresent
            ? `સક્રિય — બધા મુખ્ય ગ્રહો Rahu (${rahu.sign}) અને Ketu અક્ષની વચ્ચે છે.`
            : `સક્રિય નથી — ગ્રહો Rahu–Ketu અક્ષની બહાર સંતુલિત છે.`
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
          : language === 'bn'
          ? sadeSatiActive
            ? `সক্রিয় — আজ Saturn (${skySaturn.sign}) আপনার Moon থেকে ভাব ${saturnTransitHouse}-এ গোচর করছে।`
            : `সক্রিয় নয় — আজ Saturn (${skySaturn.sign}) আপনার Moon থেকে ভাব ${saturnTransitHouse}-এ আছে।`
          : language === 'mr'
          ? sadeSatiActive
            ? `सक्रिय — आज Saturn (${skySaturn.sign}) तुमच्या Moon पासून भाव ${saturnTransitHouse} मध्ये भ्रमण करत आहे.`
            : `सक्रिय नाही — आज Saturn (${skySaturn.sign}) तुमच्या Moon पासून भाव ${saturnTransitHouse} मध्ये आहे.`
          : language === 'ta'
          ? sadeSatiActive
            ? `செயலில் — இன்று Saturn (${skySaturn.sign}) உங்கள் Moon-இலிருந்து பாவம் ${saturnTransitHouse}-இல் சஞ்சரிக்கிறது.`
            : `இல்லை — இன்று Saturn (${skySaturn.sign}) உங்கள் Moon-இலிருந்து பாவம் ${saturnTransitHouse}-இல் உள்ளது.`
          : language === 'gu'
          ? sadeSatiActive
            ? `સક્રિય — આજે Saturn (${skySaturn.sign}) તમારા Moon થી ભાવ ${saturnTransitHouse} માં ગોચર કરે છે.`
            : `સક્રિય નથી — આજે Saturn (${skySaturn.sign}) તમારા Moon થી ભાવ ${saturnTransitHouse} માં છે.`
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
      : language === 'bn'
      ? `Venus আপনার প্রেম ও আকর্ষণের গ্রহ, যা জন্ম কুষ্ঠিতে ${venus.sign} (ভাব ${venusHouse}) ও Mars ভাব ${marsHouse}-এ আছে। আজ গোচর Venus (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) আপনার Moon থেকে ভাব ${skyVenusHouse} সক্রিয় করছে। ${venusShiftEta} ${venusNextSign}-এ গেলে সম্পর্কে আরও স্পষ্টতা আসবে।`
      : language === 'mr'
      ? `Venus तुमच्या प्रेम आणि आकर्षणाचा कारक असून जन्म कुंडलीत ${venus.sign} (भाव ${venusHouse}) आणि Mars भाव ${marsHouse} मध्ये आहे. आज गोचर Venus (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) Moon पासून भाव ${skyVenusHouse} सक्रिय करत आहे. ${venusShiftEta} ${venusNextSign} मध्ये जाताच स्पष्टता वाढेल.`
      : language === 'ta'
      ? `Venus உங்கள் காதல் மற்றும் ஈர்ப்பை நிர்ணயிக்கிறது; பிறப்பில் ${venus.sign} (பாவம் ${venusHouse}) மற்றும் Mars பாவம் ${marsHouse}-இல் உள்ளன. இன்று பெயர்ச்சி Venus (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) பாவம் ${skyVenusHouse}-ஐத் தூண்டுகிறது. ${venusShiftEta} ${venusNextSign} செல்லும்போது தெளிவு அதிகரிக்கும்.`
      : language === 'gu'
      ? `Venus તમારા પ્રેમ અને આકર્ષણનો કારક છે, જે જન્મ કુંડળીમાં ${venus.sign} (ભાવ ${venusHouse}) અને Mars ભાવ ${marsHouse} માં છે. આજે ગોચર Venus (${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign}) ભાવ ${skyVenusHouse} સક્રિય કરે છે. ${venusShiftEta} ${venusNextSign} માં જતાં સંબંધમાં સ્પષ્ટતા વધશે.`
      : `Venus (Shukra) sets your dating & attraction vibe, sitting natally in ${venus.sign} (House ${venusHouse}) alongside Mars in House ${marsHouse}. Right now, transiting Venus at ${skyVenus.degrees_in_sign.toFixed(1)}° ${skyVenus.sign} activates House ${skyVenusHouse} from your Moon${
          skyVenus.retrograde ? ' (retrograde — watch out for mixed signals or exes resurfacing)' : ' — green-flag energy for honest convos and deeper chemistry'
        }. When Venus moves into ${venusNextSign} in ${venusShiftEta}, relationship clarity and romantic momentum pick up.`;

  const career =
    language === 'hi'
      ? `Sun (भाव ${sunHouse}) आपकी महत्वाकांक्षा को ऊर्जा देता है, जबकि Mercury (${mercuryHouse}वाँ भाव) फोकस, अध्ययन और काम की गति बढ़ाता है। आज गोचर Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) भाव ${skyMercuryHouse} को सक्रिय कर रहा है${
          skyMercury.retrograde ? ' (वक्री — संदेश, डेडलाइन और समझौतों को दोबारा जांचें)' : ' — नए विचार साझा करने, नेटवर्किंग और काम आगे बढ़ाने का उत्तम समय'
        }। ${mercuryShiftEta} जब Mercury ${mercuryNextSign} में जाएगा, करियर में नई स्पष्टता आएगी।`
      : language === 'bn'
      ? `Sun (ভাব ${sunHouse}) আপনার উচ্চাকাঙ্ক্ষা ও Mercury (ভাব ${mercuryHouse}) মনোযোগ বাড়ায়। আজ গোচর Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) ভাব ${skyMercuryHouse} সক্রিয় করছে। ${mercuryShiftEta} ${mercuryNextSign}-এ গেলে ক্যারিয়ারে নতুন গতি আসবে।`
      : language === 'mr'
      ? `Sun (भाव ${sunHouse}) महत्त्वाकांक्षा आणि Mercury (भाव ${mercuryHouse}) एकाग्रता वाढवतो. आज गोचर Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) भाव ${skyMercuryHouse} सक्रिय करत आहे. ${mercuryShiftEta} ${mercuryNextSign} मध्ये गेल्यावर करिअरला नवी दिशा मिळेल.`
      : language === 'ta'
      ? `Sun (பாவம் ${sunHouse}) லட்சியத்தையும் Mercury (பாவம் ${mercuryHouse}) கவனத்தையும் வலுப்படுத்துகின்றன. இன்று பெயர்ச்சி Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) பாவம் ${skyMercuryHouse}-ஐ ஒளிரச் செய்கிறது. ${mercuryShiftEta} ${mercuryNextSign} செல்லும்போது புதிய முன்னேற்றம் வரும்.`
      : language === 'gu'
      ? `Sun (ભાવ ${sunHouse}) મહત્વાકાંક્ષા અને Mercury (ભાવ ${mercuryHouse}) એકાગ્રતા વધારે છે. આજે ગોચર Mercury (${skyMercury.degrees_in_sign.toFixed(1)}° ${skyMercury.sign}) ભાવ ${skyMercuryHouse} સક્રિય કરે છે. ${mercuryShiftEta} ${mercuryNextSign} માં જતાં કારકિર્દીમાં નવી ગતિ આવશે.`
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
      : language === 'bn'
      ? `Mars শারীরিক শক্তি এবং আপনার Moon (${moonSign}, Pada ${moon.pada ?? 1}) বিশ্রাম ও মানসিক শান্তি নিয়ন্ত্রণ করে। আজ গোচর Mars (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) ভাব ${skyMarsHouse}-এ আছে। ${marsShiftEta} ${marsNextSign}-এ গেলে শক্তি আরও ভারসাম্যপূর্ণ হবে।`
      : language === 'mr'
      ? `Mars शारीरिक ऊर्जा आणि तुमचा Moon (${moonSign}, Pada ${moon.pada ?? 1}) विश्रांती व मानसिक शांतता सांभाळतो. आज गोचर Mars (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) भाव ${skyMarsHouse} मध्ये आहे. ${marsShiftEta} ${marsNextSign} मध्ये गेल्यावर ऊर्जा स्थिर होईल.`
      : language === 'ta'
      ? `Mars உடல் ஆற்றலையும், உங்கள் Moon (${moonSign}, Pada ${moon.pada ?? 1}) ஓய்வையும் மன அமைதியையும் கட்டுப்படுத்துகின்றன. இன்று Mars (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) பாவம் ${skyMarsHouse}-இல் உள்ளது. ${marsShiftEta} ${marsNextSign} செல்லும்போது ஆற்றல் சமநிலையாகும்.`
      : language === 'gu'
      ? `Mars શારીરિક ઊર્જા અને તમારો Moon (${moonSign}, Pada ${moon.pada ?? 1}) આરામ તથા માનસિક શાંતિ સંભાળે છે. આજે ગોચર Mars (${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign}) ભાવ ${skyMarsHouse} માં છે. ${marsShiftEta} ${marsNextSign} માં જતાં ઊર્જા સ્થિર થશે.`
      : `Mars (Mangal) fuels physical stamina while your Moon (${moonSign}, ${
          moon.nakshatra ?? 'Sidereal'
        } Pada ${moon.pada ?? 1}) governs sleep and your social battery. Currently, transiting Mars is at ${skyMars.degrees_in_sign.toFixed(1)}° ${skyMars.sign} in House ${skyMarsHouse}${
          skyMars.retrograde ? ' (retrograde — protect your peace and skip burnout)' : ''
        }, alongside Natal Sun in ${sun.sign}. As Mars moves into ${marsNextSign} in ${marsShiftEta}, physical energy stabilizes and your social battery recharges.`;

  const wealth =
    language === 'hi'
      ? `Jupiter (बृहस्पति) दीर्घकालिक समृद्धि और अवसरों का कारक है, जबकि Venus धन प्रवाह को दर्शाता है। जन्म कुंडली में Jupiter ${jupiter.sign} (भाव ${jupiterHouse}) और Venus ${venus.sign} (भाव ${venusHouse}) में हैं। आज गोचर Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) भाव ${skyJupiterHouse} में रहकर सही निवेश और कौशल विकास में मदद कर रहा है। ${jupiterShiftEta} जब Jupiter ${jupiterNextSign} (भाव ${jupiterNextHouse}) में प्रवेश करेगा, नए आर्थिक अवसर खुलेंगे।`
      : language === 'bn'
      ? `Jupiter দীর্ঘমেয়াদী সমৃদ্ধি ও Venus অর্থপ্রবাহ নিয়ন্ত্রণ করে। জন্ম কুষ্ঠিতে Jupiter ${jupiter.sign} (ভাব ${jupiterHouse}) ও Venus ${venus.sign} (ভাব ${venusHouse})-এ আছে। আজ গোচর Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) ভাব ${skyJupiterHouse} সক্রিয় করছে। ${jupiterShiftEta} ${jupiterNextSign}-এ গেলে নতুন আর্থিক সুযোগ খুলবে।`
      : language === 'mr'
      ? `Jupiter दीर्घकालीन समृद्धी आणि Venus धनप्रवाह दर्शवतो. जन्म कुंडलीत Jupiter ${jupiter.sign} (भाव ${jupiterHouse}) आणि Venus ${venus.sign} (भाव ${venusHouse}) मध्ये आहेत. आज गोचर Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) भाव ${skyJupiterHouse} सक्रिय करत आहे. ${jupiterShiftEta} ${jupiterNextSign} मध्ये गेल्यावर नव्या संधी खुलतील.`
      : language === 'ta'
      ? `Jupiter நீண்டகால வளர்ச்சியையும் Venus பண வரவையும் வழிநடத்துகின்றன. பிறப்பில் Jupiter ${jupiter.sign} (பாவம் ${jupiterHouse}) மற்றும் Venus ${venus.sign} (பாவம் ${venusHouse})-இல் உள்ளன. இன்று Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) பாவம் ${skyJupiterHouse}-ஐத் தூண்டுகிறது. ${jupiterShiftEta} ${jupiterNextSign} செல்லும்போது புதிய வாய்ப்புகள் திறக்கும்.`
      : language === 'gu'
      ? `Jupiter લાંબા ગાળાની સમૃદ્ધિ અને Venus ધનપ્રવાહ દર્શાવે છે. જન્મ કુંડળીમાં Jupiter ${jupiter.sign} (ભાવ ${jupiterHouse}) અને Venus ${venus.sign} (ભાવ ${venusHouse}) માં છે. આજે ગોચર Jupiter (${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign}) ભાવ ${skyJupiterHouse} સક્રિય કરે છે. ${jupiterShiftEta} ${jupiterNextSign} માં જતાં નવી તકો ખુલશે.`
      : `Jupiter (Guru) governs long-term growth and big breaks, while Venus (Shukra) rules comfort and cash flow. Your natal Jupiter sits in ${jupiter.sign} (House ${jupiterHouse}) and Venus in ${venus.sign} (House ${venusHouse}). Today, transiting Jupiter at ${skyJupiter.degrees_in_sign.toFixed(1)}° ${skyJupiter.sign} activates House ${skyJupiterHouse} from your Moon, favoring smart budgeting and high-ROI skills. When Jupiter shifts into ${jupiterNextSign} (House ${jupiterNextHouse}) in ${jupiterShiftEta}, new financial momentum and opportunities open up.`;

  const obstacles =
    language === 'hi'
      ? `Saturn (शनि) धैर्य और अनुशासन की परीक्षा लेकर जीवन में स्थिरता लाता है। अभी Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) आपके Moon से भाव ${saturnTransitHouse} में है${
          skySaturn.retrograde ? ' (वक्री — अधूरे कार्यों को पूरा करने का समय)' : ''
        }${sadeSatiActive ? ' — सक्रिय Sade Sati चरण, जिसमें धैर्य और स्पष्ट सीमाएं लाभदायक रहेंगी।' : '।'} ${saturnShiftEta} जब Saturn ${saturnNextSign} (भाव ${saturnNextHouse}) में जाएगा, पुरानी बाधाएं धीरे-धीरे दूर होंगी।`
      : language === 'bn'
      ? `Saturn ধৈর্য ও শৃঙ্খলার পরীক্ষা নিয়ে জীবনে স্থায়িত্ব আনে। বর্তমানে Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) আপনার Moon থেকে ভাব ${saturnTransitHouse}-এ আছে${sadeSatiActive ? ' — সক্রিয় Sade Sati পর্যায়।' : '।'} ${saturnShiftEta} ${saturnNextSign}-এ গেলে পুরোনো বাধা ধীরে ধীরে কমবে।`
      : language === 'mr'
      ? `Saturn संयम आणि शिस्तीची परीक्षा घेऊन जीवनात स्थैर्य आणतो. सध्या Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) तुमच्या Moon पासून भाव ${saturnTransitHouse} मध्ये आहे${sadeSatiActive ? ' — सक्रिय Sade Sati टप्पा.' : '.'} ${saturnShiftEta} ${saturnNextSign} मध्ये गेल्यावर जुने अडथळे दूर होतील.`
      : language === 'ta'
      ? `Saturn பொறுமையையும் ஒழுக்கத்தையும் சோதித்து நிலைத்தன்மையைத் தருகிறது. தற்போது Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) உங்கள் Moon-இலிருந்து பாவம் ${saturnTransitHouse}-இல் உள்ளது${sadeSatiActive ? ' — செயலில் உள்ள Sade Sati காலம்.' : '.'} ${saturnShiftEta} ${saturnNextSign} செல்லும்போது தடைகள் குறையும்.`
      : language === 'gu'
      ? `Saturn ધૈર્ય અને શિસ્તની કસોટી લઈ જીવનમાં સ્થિરતા લાવે છે. હાલ Saturn (${skySaturn.degrees_in_sign.toFixed(1)}° ${skySaturn.sign}) તમારા Moon થી ભાવ ${saturnTransitHouse} માં છે${sadeSatiActive ? ' — સક્રિય Sade Sati તબક્કો.' : '.'} ${saturnShiftEta} ${saturnNextSign} માં જતાં જૂના અવરોધો દૂર થશે.`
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
