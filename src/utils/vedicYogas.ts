import type { DoshaBody, DoshaLang } from './vedicDoshas';

export interface YogaCheck {
  id: string;
  name: string;
  present: boolean;
  summary: string;
}

const SIGNS = [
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

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);

function signIdx(sign?: string): number {
  if (!sign) return -1;
  return SIGNS.findIndex((s) => s.toLowerCase() === sign.trim().toLowerCase());
}

function houseFrom(planetSign?: string, anchorSign?: string): number {
  const p = signIdx(planetSign);
  const a = signIdx(anchorSign);
  if (p < 0 || a < 0) return -1;
  return ((p - a + 12) % 12) + 1;
}

function sameSign(a?: DoshaBody, b?: DoshaBody): boolean {
  const ia = signIdx(a?.sign);
  const ib = signIdx(b?.sign);
  return ia >= 0 && ia === ib;
}

function pick(lang: DoshaLang, map: Record<DoshaLang, string>): string {
  return map[lang] ?? map.en;
}

const SECTION_LABELS: Record<
  DoshaLang,
  { title: string; active: string; notActive: string; morePrefix: string; unlockBtn: string }
> = {
  en: {
    title: 'Auspicious Yogas',
    active: 'Active',
    notActive: 'Not active',
    morePrefix: 'more Yogas (Pancha Mahapurusha, Gajakesari, Budhaditya & more)',
    unlockBtn: 'Unlock All 10 Yogas with Cosmic Plus',
  },
  hi: {
    title: 'शुभ योग (Yogas)',
    active: 'सक्रिय',
    notActive: 'सक्रिय नहीं',
    morePrefix: 'और शुभ योग (पंच महापुरुष, गजकेसरी, बुधादित्य व अन्य)',
    unlockBtn: 'Plus के साथ सभी योग अनलॉक करें',
  },
  bn: {
    title: 'শুভ যোগ (Yogas)',
    active: 'সক্রিয়',
    notActive: 'সক্রিয় নয়',
    morePrefix: 'আরও শুভ যোগ (পঞ্চ মহাপুরুষ, গজকেশরী, বুধাদিত্য ও আরও)',
    unlockBtn: 'Plus দিয়ে সব যোগ আনলক করুন',
  },
  mr: {
    title: 'शुभ योग (Yogas)',
    active: 'सक्रिय',
    notActive: 'सक्रिय नाही',
    morePrefix: 'आणखी शुभ योग (पंच महापुरुष, गजकेसरी, बुधादित्य व इतर)',
    unlockBtn: 'Plus सह सर्व योग अनलॉक करा',
  },
  ta: {
    title: 'சுப யோகங்கள் (Yogas)',
    active: 'செயலில்',
    notActive: 'இல்லை',
    morePrefix: 'மேலும் சுப யோகங்கள் (பஞ்ச மஹாபுருஷ, கஜகேசரி, புதாதித்ய)',
    unlockBtn: 'Plus மூலம் அனைத்து யோகங்களையும் திறக்கவும்',
  },
  gu: {
    title: 'શુભ યોગ (Yogas)',
    active: 'સક્રિય',
    notActive: 'સક્રિય નથી',
    morePrefix: 'વધુ શુભ યોગ (પંચ મહાપુરુષ, ગજકેસરી, બુધાદિત્ય અને વધુ)',
    unlockBtn: 'Plus સાથે બધા યોગ અનલોક કરો',
  },
};

export function getYogaSectionLabels(language: DoshaLang) {
  return SECTION_LABELS[language] ?? SECTION_LABELS.en;
}

/**
 * Evaluates 10 classical Vedic Yogas from sidereal natal placements.
 * Pancha Mahapurusha Yogas anchor to Lagna when provided; otherwise Moon (Chandra Lagna).
 */
export function evaluateAllVedicYogas(params: {
  natal: Record<string, DoshaBody | undefined>;
  lagnaSign?: string;
  language?: DoshaLang;
}): { yogas: YogaCheck[]; activeYogaCount: number } {
  const { natal, lagnaSign } = params;
  const lang: DoshaLang = params.language ?? 'en';

  const sun = natal.sun;
  const moon = natal.moon;
  const mars = natal.mars;
  const mercury = natal.mercury;
  const jupiter = natal.jupiter;
  const venus = natal.venus;
  const saturn = natal.saturn;

  const anchorSign = lagnaSign ?? moon?.sign;
  const basisLabel = lagnaSign ? 'Lagna' : 'Moon';

  // 1. Gajakesari Yoga (Jupiter in 1, 4, 7, 10 from Moon)
  const jupFromMoon = houseFrom(jupiter?.sign, moon?.sign);
  const gajakesari = KENDRA_HOUSES.has(jupFromMoon);

  // 2. Budhaditya Yoga (Sun + Mercury same sign)
  const budhaditya = sameSign(sun, mercury);

  // 3. Chandra-Mangal Yoga (Moon + Mars same sign)
  const chandraMangal = sameSign(moon, mars);

  // 4. Hamsa Yoga (Jupiter own/exalted in Kendra)
  const jupH = houseFrom(jupiter?.sign, anchorSign);
  const hamsa =
    KENDRA_HOUSES.has(jupH) &&
    ['Sagittarius', 'Pisces', 'Cancer'].includes(jupiter?.sign ?? '');

  // 5. Malavya Yoga (Venus own/exalted in Kendra)
  const venH = houseFrom(venus?.sign, anchorSign);
  const malavya =
    KENDRA_HOUSES.has(venH) &&
    ['Taurus', 'Libra', 'Pisces'].includes(venus?.sign ?? '');

  // 6. Ruchaka Yoga (Mars own/exalted in Kendra)
  const marH = houseFrom(mars?.sign, anchorSign);
  const ruchaka =
    KENDRA_HOUSES.has(marH) &&
    ['Aries', 'Scorpio', 'Capricorn'].includes(mars?.sign ?? '');

  // 7. Bhadra Yoga (Mercury own/exalted in Kendra)
  const merH = houseFrom(mercury?.sign, anchorSign);
  const bhadra =
    KENDRA_HOUSES.has(merH) &&
    ['Gemini', 'Virgo'].includes(mercury?.sign ?? '');

  // 8. Sasa Yoga (Saturn own/exalted in Kendra)
  const satH = houseFrom(saturn?.sign, anchorSign);
  const sasa =
    KENDRA_HOUSES.has(satH) &&
    ['Capricorn', 'Aquarius', 'Libra'].includes(saturn?.sign ?? '');

  // 9. Sunapha / Anapha Yoga (Mars/Me/Ju/Ve/Sa in 2nd or 12th from Moon)
  const secondOrTwelfth = [
    { name: 'Mars', body: mars },
    { name: 'Mercury', body: mercury },
    { name: 'Jupiter', body: jupiter },
    { name: 'Venus', body: venus },
    { name: 'Saturn', body: saturn },
  ].filter((p) => {
    const h = houseFrom(p.body?.sign, moon?.sign);
    return h === 2 || h === 12;
  });
  const sunaphaAnapha = secondOrTwelfth.length > 0;

  // 10. Veshi Yoga (Mercury/Jupiter/Venus in 2nd from Sun)
  const veshiPlanets = [
    { name: 'Mercury', body: mercury },
    { name: 'Jupiter', body: jupiter },
    { name: 'Venus', body: venus },
  ].filter((p) => houseFrom(p.body?.sign, sun?.sign) === 2);
  const veshi = veshiPlanets.length > 0;

  const yogas: YogaCheck[] = [
    {
      id: 'gajakesari',
      name: 'Gajakesari Yoga',
      present: gajakesari,
      summary: pick(lang, {
        en: gajakesari
          ? `Active — Jupiter (${jupiter?.sign}) sits in House ${jupFromMoon} from your Moon, boosting wisdom, respect & steady growth.`
          : `Not active — Jupiter sits in House ${jupFromMoon} from your Moon (needs 1, 4, 7, or 10).`,
        hi: gajakesari
          ? `सक्रिय — Jupiter (${jupiter?.sign}) आपके Moon से भाव ${jupFromMoon} में है; बुद्धि, सम्मान और निरंतर प्रगति देता है।`
          : `सक्रिय नहीं — Jupiter Moon से भाव ${jupFromMoon} में है (1, 4, 7 या 10 चाहिए)।`,
        bn: gajakesari
          ? `সক্রিয় — Jupiter (${jupiter?.sign}) আপনার Moon থেকে ভাব ${jupFromMoon}-এ আছে; জ্ঞান ও সম্মান বাড়ায়।`
          : `সক্রিয় নয় — Jupiter Moon থেকে ভাব ${jupFromMoon}-এ আছে।`,
        mr: gajakesari
          ? `सक्रिय — Jupiter (${jupiter?.sign}) तुमच्या Moon पासून भाव ${jupFromMoon} मध्ये आहे; ज्ञान आणि प्रतिष्ठा देतो.`
          : `सक्रिय नाही — Jupiter Moon पासून भाव ${jupFromMoon} मध्ये आहे.`,
        ta: gajakesari
          ? `செயலில் — Jupiter (${jupiter?.sign}) உங்கள் Moon-இலிருந்து பாவம் ${jupFromMoon}-இல் உள்ளது; அறிவும் மதிப்பும் வளரும்.`
          : `இல்லை — Jupiter Moon-இலிருந்து பாவம் ${jupFromMoon}-இல் உள்ளது.`,
        gu: gajakesari
          ? `સક્રિય — Jupiter (${jupiter?.sign}) તમારા Moon થી ભાવ ${jupFromMoon} માં છે; જ્ઞાન અને માન-સન્માન વધારે છે.`
          : `સક્રિય નથી — Jupiter Moon થી ભાવ ${jupFromMoon} માં છે.`,
      }),
    },
    {
      id: 'budhaditya',
      name: 'Budhaditya Yoga',
      present: budhaditya,
      summary: pick(lang, {
        en: budhaditya
          ? `Active — Sun and Mercury share ${sun?.sign}, sharpening intelligence, speech & leadership confidence.`
          : `Not active — Sun (${sun?.sign ?? '—'}) and Mercury (${mercury?.sign ?? '—'}) sit in different signs.`,
        hi: budhaditya
          ? `सक्रिय — Sun और Mercury दोनों ${sun?.sign} में हैं; तीव्र बुद्धि, वाणी और नेतृत्व क्षमता बढ़ती है।`
          : `सक्रिय नहीं — Sun (${sun?.sign ?? '—'}) और Mercury (${mercury?.sign ?? '—'}) अलग राशियों में हैं।`,
        bn: budhaditya
          ? `সক্রিয় — Sun ও Mercury একই রাশিতে (${sun?.sign}) আছে; বুদ্ধি ও নেতৃত্বের শক্তি বাড়ায়।`
          : `সক্রিয় নয় — Sun ও Mercury আলাদা রাশিতে আছে।`,
        mr: budhaditya
          ? `सक्रिय — Sun आणि Mercury दोन्ही ${sun?.sign} मध्ये आहेत; बुद्धिमत्ता आणि संवाद कौशल्य वाढते.`
          : `सक्रिय नाही — Sun आणि Mercury वेगळ्या राशींत आहेत.`,
        ta: budhaditya
          ? `செயலில் — Sun மற்றும் Mercury இரண்டும் ${sun?.sign}-இல் உள்ளன; கூர்மையான அறிவும் பேச்சுத் திறனும் தரும்.`
          : `இல்லை — Sun மற்றும் Mercury வெவ்வேறு ராசிகளில் உள்ளன.`,
        gu: budhaditya
          ? `સક્રિય — Sun અને Mercury બંને ${sun?.sign} માં છે; તીવ્ર બુદ્ધિ અને નેતૃત્વ ક્ષમતા વધારે છે.`
          : `સક્રિય નથી — Sun અને Mercury અલગ રાશિઓમાં છે.`,
      }),
    },
    {
      id: 'sasa',
      name: 'Sasa Yoga',
      present: sasa,
      summary: pick(lang, {
        en: sasa
          ? `Active — Saturn (${saturn?.sign}) sits strong in House ${satH} from ${basisLabel}, rewarding discipline with lasting authority.`
          : `Not active — Requires Saturn in Capricorn, Aquarius, or Libra in a Kendra house from ${basisLabel}.`,
        hi: sasa
          ? `सक्रिय — Saturn (${saturn?.sign}) ${basisLabel} से भाव ${satH} में बलवान है; अनुशासन से स्थायी सफलता देता है।`
          : `सक्रिय नहीं — ${basisLabel} से केंद्र भाव में स्वराशि/उच्च Saturn होने पर बनता है।`,
        bn: sasa
          ? `সক্রিয় — Saturn (${saturn?.sign}) ${basisLabel} থেকে ভাব ${satH}-এ শক্তিশালী; শৃঙ্খলায় দীর্ঘস্থায়ী সাফল্য দেয়।`
          : `সক্রিয় নয় — কেন্দ্র ভাবে বলবান Saturn থাকলে গঠিত হয়।`,
        mr: sasa
          ? `सक्रिय — Saturn (${saturn?.sign}) ${basisLabel} पासून भाव ${satH} मध्ये बलवान आहे; शिस्तीतून कायमचे यश मिळते.`
          : `सक्रिय नाही — केंद्र भावात बलवान Saturn असल्यास तयार होतो.`,
        ta: sasa
          ? `செயலில் — Saturn (${saturn?.sign}) ${basisLabel}-இலிருந்து பாவம் ${satH}-இல் வலுவாக உள்ளது; ஒழுக்கத்தால் நிலைத்த வெற்றி.`
          : `இல்லை — கேந்திர பாவத்தில் வலிமையான Saturn தேவை.`,
        gu: sasa
          ? `સક્રિય — Saturn (${saturn?.sign}) ${basisLabel} થી ભાવ ${satH} માં બળવાન છે; શિસ્તથી કાયમી સફળતા મળે છે.`
          : `સક્રિય નથી — કેન્દ્ર ભાવમાં બળવાન Saturn હોય તો બને છે.`,
      }),
    },
    {
      id: 'hamsa',
      name: 'Hamsa Yoga',
      present: hamsa,
      summary: pick(lang, {
        en: hamsa
          ? `Active — Jupiter (${jupiter?.sign}) shines in House ${jupH} from ${basisLabel}, supporting wisdom, kindness & fortunate timing.`
          : `Not active — Requires Jupiter in Sagittarius, Pisces, or Cancer in a Kendra house from ${basisLabel}.`,
        hi: hamsa
          ? `सक्रिय — Jupiter (${jupiter?.sign}) ${basisLabel} से भाव ${jupH} में शुभ है; विवेक, सम्मान और सौभाग्य बढ़ाता है।`
          : `सक्रिय नहीं — ${basisLabel} से केंद्र में स्वराशि/उच्च Jupiter होने पर बनता है।`,
        bn: hamsa
          ? `সক্রিয় — Jupiter (${jupiter?.sign}) ${basisLabel} থেকে ভাব ${jupH}-এ শুভ; প্রজ্ঞা ও সৌভাগ্য আনে।`
          : `সক্রিয় নয় — কেন্দ্র ভাবে বলবান Jupiter থাকলে গঠিত হয়।`,
        mr: hamsa
          ? `सक्रिय — Jupiter (${jupiter?.sign}) ${basisLabel} पासून भाव ${jupH} मध्ये शुभ आहे; विवेक आणि भाग्य वाढवतो.`
          : `सक्रिय नाही — केंद्र भावात बलवान Jupiter असल्यास तयार होतो.`,
        ta: hamsa
          ? `செயலில் — Jupiter (${jupiter?.sign}) ${basisLabel}-இலிருந்து பாவம் ${jupH}-இல் வலுவாக உள்ளது; ஞானமும் நற்பலனும் தரும்.`
          : `இல்லை — கேந்திர பாவத்தில் வலிமையான Jupiter தேவை.`,
        gu: hamsa
          ? `સક્રિય — Jupiter (${jupiter?.sign}) ${basisLabel} થી ભાવ ${jupH} માં શુભ છે; વિવેક અને સૌભાગ્ય આપે છે.`
          : `સક્રિય નથી — કેન્દ્ર ભાવમાં બળવાન Jupiter હોય તો બને છે.`,
      }),
    },
    {
      id: 'malavya',
      name: 'Malavya Yoga',
      present: malavya,
      summary: pick(lang, {
        en: malavya
          ? `Active — Venus (${venus?.sign}) sits strong in House ${venH} from ${basisLabel}, enhancing charm, taste, comfort & creative flair.`
          : `Not active — Requires Venus in Taurus, Libra, or Pisces in a Kendra house from ${basisLabel}.`,
        hi: malavya
          ? `सक्रिय — Venus (${venus?.sign}) ${basisLabel} से भाव ${venH} में बलवान है; आकर्षण, कला और सुख-सुविधाएं बढ़ाता है।`
          : `सक्रिय नहीं — ${basisLabel} से केंद्र में स्वराशि/उच्च Venus होने पर बनता है।`,
        bn: malavya
          ? `সক্রিয় — Venus (${venus?.sign}) ${basisLabel} থেকে ভাব ${venH}-এ শক্তিশালী; সৃজনশীলতা ও স্বাচ্ছন্দ্য বাড়ায়।`
          : `সক্রিয় নয় — কেন্দ্র ভাবে বলবান Venus থাকলে গঠিত হয়।`,
        mr: malavya
          ? `सक्रिय — Venus (${venus?.sign}) ${basisLabel} पासून भाव ${venH} मध्ये बलवान आहे; कलात्मकता आणि सुख वाढते.`
          : `सक्रिय नाही — केंद्र भावात बलवान Venus असल्यास तयार होतो.`,
        ta: malavya
          ? `செயலில் — Venus (${venus?.sign}) ${basisLabel}-இலிருந்து பாவம் ${venH}-இல் வலுவாக உள்ளது; கலைநயமும் வசதியும் தரும்.`
          : `இல்லை — கேந்திர பாவத்தில் வலிமையான Venus தேவை.`,
        gu: malavya
          ? `સક્રિય — Venus (${venus?.sign}) ${basisLabel} થી ભાવ ${venH} માં બળવાન છે; આકર્ષણ અને સુખ-સમૃદ્ધિ આપે છે.`
          : `સક્રિય નથી — કેન્દ્ર ભાવમાં બળવાન Venus હોય તો બને છે.`,
      }),
    },
    {
      id: 'ruchaka',
      name: 'Ruchaka Yoga',
      present: ruchaka,
      summary: pick(lang, {
        en: ruchaka
          ? `Active — Mars (${mars?.sign}) sits strong in House ${marH} from ${basisLabel}, fueling courage, boldness & executive drive.`
          : `Not active — Requires Mars in Aries, Scorpio, or Capricorn in a Kendra house from ${basisLabel}.`,
        hi: ruchaka
          ? `सक्रिय — Mars (${mars?.sign}) ${basisLabel} से भाव ${marH} में बलवान है; साहस, आत्मबल और निर्णय शक्ति देता है।`
          : `सक्रिय नहीं — ${basisLabel} से केंद्र में स्वराशि/उच्च Mars होने पर बनता है।`,
        bn: ruchaka
          ? `সক্রিয় — Mars (${mars?.sign}) ${basisLabel} থেকে ভাব ${marH}-এ শক্তিশালী; সাহস ও উদ্যোগ বাড়ায়।`
          : `সক্রিয় নয় — কেন্দ্র ভাবে বলবান Mars থাকলে গঠিত হয়।`,
        mr: ruchaka
          ? `सक्रिय — Mars (${mars?.sign}) ${basisLabel} पासून भाव ${marH} मध्ये बलवान आहे; धैर्य आणि नेतृत्व देतो.`
          : `सक्रिय नाही — केंद्र भावात बलवान Mars असल्यास तयार होतो.`,
        ta: ruchaka
          ? `செயலில் — Mars (${mars?.sign}) ${basisLabel}-இலிருந்து பாவம் ${marH}-இல் வலுவாக உள்ளது; துணிவும் தலைமைத்துவமும் தரும்.`
          : `இல்லை — கேந்திர பாவத்தில் வலிமையான Mars தேவை.`,
        gu: ruchaka
          ? `સક્રિય — Mars (${mars?.sign}) ${basisLabel} થી ભાવ ${marH} માં બળવાન છે; સાહસ અને નિર્ણય શક્તિ આપે છે.`
          : `સક્રિય નથી — કેન્દ્ર ભાવમાં બળવાન Mars હોય તો બને છે.`,
      }),
    },
    {
      id: 'bhadra',
      name: 'Bhadra Yoga',
      present: bhadra,
      summary: pick(lang, {
        en: bhadra
          ? `Active — Mercury (${mercury?.sign}) sits strong in House ${merH} from ${basisLabel}, elevating wit, business sense & communication.`
          : `Not active — Requires Mercury in Gemini or Virgo in a Kendra house from ${basisLabel}.`,
        hi: bhadra
          ? `सक्रिय — Mercury (${mercury?.sign}) ${basisLabel} से भाव ${merH} में बलवान है; तार्किक सोच, व्यापार व संवाद को निखारता है।`
          : `सक्रिय नहीं — ${basisLabel} से केंद्र में स्वराशि/उच्च Mercury होने पर बनता है।`,
        bn: bhadra
          ? `সক্রিয় — Mercury (${mercury?.sign}) ${basisLabel} থেকে ভাব ${merH}-এ শক্তিশালী; বুদ্ধি ও ব্যবসায়িক দক্ষতা বাড়ায়।`
          : `সক্রিয় নয় — কেন্দ্র ভাবে বলবান Mercury থাকলে গঠিত হয়।`,
        mr: bhadra
          ? `सक्रिय — Mercury (${mercury?.sign}) ${basisLabel} पासून भाव ${merH} मध्ये बलवान आहे; तर्क आणि संवाद कौशल्य वाढते.`
          : `सक्रिय नाही — केंद्र भावात बलवान Mercury असल्यास तयार होतो.`,
        ta: bhadra
          ? `செயலில் — Mercury (${mercury?.sign}) ${basisLabel}-இலிருந்து பாவம் ${merH}-இல் வலுவாக உள்ளது; வணிகத் திறனும் அறிவும் வளரும்.`
          : `இல்லை — கேந்திர பாவத்தில் வலிமையான Mercury தேவை.`,
        gu: bhadra
          ? `સક્રિય — Mercury (${mercury?.sign}) ${basisLabel} થી ભાવ ${merH} માં બળવાન છે; વ્યાપારિક સૂઝ અને સંવાદ વધારે છે.`
          : `સક્રિય નથી — કેન્દ્ર ભાવમાં બળવાન Mercury હોય તો બને છે.`,
      }),
    },
    {
      id: 'chandra_mangal',
      name: 'Chandra-Mangal Yoga',
      present: chandraMangal,
      summary: pick(lang, {
        en: chandraMangal
          ? `Active — Moon and Mars share ${moon?.sign}, giving fierce resilience, hustle instinct & independent money energy.`
          : `Not active — Moon (${moon?.sign ?? '—'}) and Mars (${mars?.sign ?? '—'}) are in different signs.`,
        hi: chandraMangal
          ? `सक्रिय — Moon और Mars दोनों ${moon?.sign} में हैं; साहस, परिश्रम और आर्थिक आत्मनिर्भरता बढ़ती है।`
          : `सक्रिय नहीं — Moon और Mars अलग राशियों में हैं।`,
        bn: chandraMangal
          ? `সক্রিয় — Moon ও Mars একই রাশিতে (${moon?.sign}) রয়েছে; সাহস ও আর্থিক উদ্যোগ বাড়ায়।`
          : `সক্রিয় নয় — Moon ও Mars আলাদা রাশিতে আছে।`,
        mr: chandraMangal
          ? `सक्रिय — Moon आणि Mars दोन्ही ${moon?.sign} मध्ये आहेत; जिद्द आणि आर्थिक गती वाढते.`
          : `सक्रिय नाही — Moon आणि Mars वेगळ्या राशींत आहेत.`,
        ta: chandraMangal
          ? `செயலில் — Moon மற்றும் Mars இரண்டும் ${moon?.sign}-இல் உள்ளன; துணிச்சலும் நிதி முன்னேற்றமும் தரும்.`
          : `இல்லை — Moon மற்றும் Mars வெவ்வேறு ராசிகளில் உள்ளன.`,
        gu: chandraMangal
          ? `સક્રિય — Moon અને Mars બંને ${moon?.sign} માં છે; મહેનત અને આર્થિક આત્મનિર્ભરતા વધારે છે.`
          : `સક્રિય નથી — Moon અને Mars અલગ રાશિઓમાં છે.`,
      }),
    },
    {
      id: 'sunapha_anapha',
      name: 'Sunapha / Anapha Yoga',
      present: sunaphaAnapha,
      summary: pick(lang, {
        en: sunaphaAnapha
          ? `Active — Your Moon is supported by ${secondOrTwelfth.map((p) => p.name).join(', ')} in House 2/12, bringing self-made stability & charisma.`
          : 'Not active — No supporting planet flanks House 2 or 12 from your Moon.',
        hi: sunaphaAnapha
          ? `सक्रिय — आपके Moon के 2रे/12वें भाव में ${secondOrTwelfth.map((p) => p.name).join(', ')} स्थित हैं; आत्मबल व स्थिरता देते हैं।`
          : 'सक्रिय नहीं — Moon के 2रे/12वें भाव में कोई सहायक ग्रह नहीं है।',
        bn: sunaphaAnapha
          ? `সক্রিয় — আপনার Moon-এর ২য়/১২তম ভাবে ${secondOrTwelfth.map((p) => p.name).join(', ')} আছে; স্বনির্ভর সাফল্য দেয়।`
          : 'সক্রিয় নয় — Moon-এর ২য়/১২তম ভাবে কোনো সহায়ক গ্রহ নেই।',
        mr: sunaphaAnapha
          ? `सक्रिय — तुमच्या Moon च्या २ऱ्या/१२व्या भावात ${secondOrTwelfth.map((p) => p.name).join(', ')} आहेत; स्वबळावर प्रगती मिळते.`
          : 'सक्रिय नाही — Moon च्या २ऱ्या/१२व्या भावात सहाय्यक ग्रह नाही.',
        ta: sunaphaAnapha
          ? `செயலில் — உங்கள் Moon-இன் 2/12-ஆம் பாவத்தில் ${secondOrTwelfth.map((p) => p.name).join(', ')} உள்ளன; சுய முயற்சியில் உயர்வு.`
          : 'இல்லை — Moon-இன் 2/12-ஆம் பாவத்தில் துணை கிரகம் இல்லை.',
        gu: sunaphaAnapha
          ? `સક્રિય — તમારા Moon ના 2જા/12મા ભાવમાં ${secondOrTwelfth.map((p) => p.name).join(', ')} છે; સ્વબળે સ્થિરતા આપે છે.`
          : 'સક્રિય નથી — Moon ના 2જા/12મા ભાવમાં કોઈ સહાયક ગ્રહ નથી.',
      }),
    },
    {
      id: 'veshi',
      name: 'Shubha Veshi Yoga',
      present: veshi,
      summary: pick(lang, {
        en: veshi
          ? `Active — ${veshiPlanets.map((p) => p.name).join(', ')} sits in House 2 from Sun, lending clear expression, balance & calm credibility.`
          : 'Not active — Mercury, Jupiter, and Venus are not in the 2nd sign from your Sun.',
        hi: veshi
          ? `सक्रिय — Sun से दूसरे भाव में ${veshiPlanets.map((p) => p.name).join(', ')} है; स्पष्ट वाणी और संतुलित प्रभाव देता है।`
          : 'सक्रिय नहीं — Sun से दूसरे भाव में शुभ ग्रह नहीं हैं।',
        bn: veshi
          ? `সক্রিয় — Sun থেকে ২য় ভাবে ${veshiPlanets.map((p) => p.name).join(', ')} রয়েছে; শান্ত আত্মবিশ্বাস দেয়।`
          : 'সক্রিয় নয় — Sun থেকে ২য় ভাবে শুভ গ্রহ নেই।',
        mr: veshi
          ? `सक्रिय — Sun पासून २ऱ्या भावात ${veshiPlanets.map((p) => p.name).join(', ')} आहे; प्रभावी संवाद व संतुलन देतो.`
          : 'सक्रिय नाही — Sun पासून २ऱ्या भावात शुभ ग्रह नाही.',
        ta: veshi
          ? `செயலில் — Sun-இலிருந்து 2-ஆம் பாவத்தில் ${veshiPlanets.map((p) => p.name).join(', ')} உள்ளது; தெளிவான பேச்சும் மதிப்பும் தரும்.`
          : 'இல்லை — Sun-இலிருந்து 2-ஆம் பாவத்தில் சுப கிரகம் இல்லை.',
        gu: veshi
          ? `સક્રિય — Sun થી 2જા ભાવમાં ${veshiPlanets.map((p) => p.name).join(', ')} છે; સ્પષ્ટ અભિવ્યક્તિ અને વિશ્વસનીયતા આપે છે.`
          : 'સક્રિય નથી — Sun થી 2જા ભાવમાં શુભ ગ્રહ નથી.',
      }),
    },
  ];

  // Sort active yogas first so the best highlights always appear on top
  const sorted = [...yogas].sort((a, b) => Number(b.present) - Number(a.present));
  const activeYogaCount = sorted.filter((y) => y.present).length;
  return { yogas: sorted, activeYogaCount };
}
