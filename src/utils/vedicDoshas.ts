export type DoshaLang = 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';

export interface DoshaBody {
  sign: string;
  longitude?: number;
}

export interface DoshaCheck {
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

function signIdx(sign: string): number {
  const i = SIGNS.findIndex((s) => s.toLowerCase() === sign.trim().toLowerCase());
  return i >= 0 ? i : 0;
}

function houseFrom(planetSign: string, moonSign: string): number {
  return ((signIdx(planetSign) - signIdx(moonSign) + 12) % 12) + 1;
}

function sameSign(a?: DoshaBody, b?: DoshaBody): boolean {
  if (!a || !b) return false;
  return signIdx(a.sign) === signIdx(b.sign);
}

function isKaalSarpPresent(bodies: Record<string, DoshaBody | undefined>): boolean {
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

function pick(lang: DoshaLang, map: Record<DoshaLang, string>): string {
  return map[lang] ?? map.en;
}

export function evaluateAllVedicDoshas(params: {
  natal: Record<string, DoshaBody | undefined>;
  skySaturnSign: string;
  language?: DoshaLang;
}): { doshas: DoshaCheck[]; activeDoshaCount: number } {
  const { natal, skySaturnSign } = params;
  const lang: DoshaLang = params.language ?? 'en';

  const moon = natal.moon ?? { sign: 'Aries', longitude: 0 };
  const sun = natal.sun ?? { sign: 'Aries', longitude: 0 };
  const mars = natal.mars ?? { sign: 'Aries', longitude: 0 };
  const mercury = natal.mercury;
  const jupiter = natal.jupiter;
  const venus = natal.venus;
  const saturn = natal.saturn;
  const rahu = natal.rahu;
  const ketu = natal.ketu;
  const moonSign = moon.sign;

  // 1. Mangal (Kuja) Dosha
  const marsHouse = houseFrom(mars.sign, moonSign);
  const mangalPresent = [1, 2, 4, 7, 8, 12].includes(marsHouse);

  // 2. Kaal Sarp Dosha
  const kaalSarpPresent = isKaalSarpPresent(natal);

  // 3. Shani Sade Sati (transiting Saturn in 12th, 1st, or 2nd from Moon)
  const saturnTransitHouse = houseFrom(skySaturnSign, moonSign);
  const sadeSatiActive = [12, 1, 2].includes(saturnTransitHouse);
  const sadeSatiPhase =
    saturnTransitHouse === 12
      ? pick(lang, {
          en: 'Rising phase',
          hi: 'प्रथम (उदय) चरण',
          bn: 'প্রথম পর্ব',
          mr: 'पहिला टप्पा',
          ta: 'விரய (முதல்) கட்டம்',
          gu: 'પ્રથમ તબક્કો',
        })
      : saturnTransitHouse === 1
      ? pick(lang, {
          en: 'Peak phase',
          hi: 'मध्य (शिखर) चरण',
          bn: 'মধ্য (শিখর) পর্ব',
          mr: 'मधला (शिखर) टप्पा',
          ta: 'ஜென்ம (உச்ச) கட்டம்',
          gu: 'મધ્ય (શિખર) તબક્કો',
        })
      : pick(lang, {
          en: 'Setting phase',
          hi: 'अंतिम (उतरता) चरण',
          bn: 'শেষ পর্ব',
          mr: 'शेवटचा टप्पा',
          ta: 'பாத (இறுதி) கட்டம்',
          gu: 'અંતિમ તબક્કો',
        });

  // 4. Shani Dhaiya (Panoti: transiting Saturn in 4th or 8th from Moon)
  const dhaiyaActive = saturnTransitHouse === 4 || saturnTransitHouse === 8;
  const dhaiyaKind =
    saturnTransitHouse === 4 ? 'Kantaka Shani (4th)' : 'Ashtama Shani (8th)';

  // 5. Pitra Dosha (Sun conjunct Rahu or Ketu, classical sign-level check)
  const sunWithRahu = sameSign(sun, rahu);
  const sunWithKetu = sameSign(sun, ketu);
  const pitraPresent = sunWithRahu || sunWithKetu;

  // 6. Guru Chandal Dosha (Jupiter conjunct Rahu or Ketu)
  const guruRahu = sameSign(jupiter, rahu);
  const guruKetu = sameSign(jupiter, ketu);
  const guruChandalPresent = guruRahu || guruKetu;

  // 7. Grahan Dosha (Sun or Moon conjunct Rahu or Ketu)
  const moonWithNode = sameSign(moon, rahu) || sameSign(moon, ketu);
  const grahanPresent = pitraPresent || moonWithNode;

  // 8. Vish Dosha (Moon conjunct Saturn)
  const vishPresent = sameSign(moon, saturn);

  // 9. Angarak Dosha (Mars conjunct Rahu or Ketu)
  const angarakPresent = sameSign(mars, rahu) || sameSign(mars, ketu);

  // 10. Kemadruma Dosha (no Mars, Mercury, Jupiter, Venus, or Saturn in 2nd or 12th from Moon)
  const flankingPlanets = [
    { name: 'Mars', body: mars },
    { name: 'Mercury', body: mercury },
    { name: 'Jupiter', body: jupiter },
    { name: 'Venus', body: venus },
    { name: 'Saturn', body: saturn },
  ].filter((p) => {
    if (!p.body) return false;
    const h = houseFrom(p.body.sign, moonSign);
    return h === 2 || h === 12;
  });
  const kemadrumaPresent = flankingPlanets.length === 0;

  const doshas: DoshaCheck[] = [
    {
      id: 'mangal',
      name: 'Mangal Dosha',
      present: mangalPresent,
      summary: pick(lang, {
        en: mangalPresent
          ? `Present — Natal Mars (${mars.sign}) sits in House ${marsHouse} from your Moon.`
          : `Not present — Natal Mars (${mars.sign}) sits in House ${marsHouse} from your Moon.`,
        hi: mangalPresent
          ? `सक्रिय — जन्म कुंडली में Mars (${mars.sign}) आपके Moon से भाव ${marsHouse} में है।`
          : `सक्रिय नहीं — जन्म कुंडली में Mars (${mars.sign}) आपके Moon से भाव ${marsHouse} में है।`,
        bn: mangalPresent
          ? `সক্রিয় — জন্ম কুষ্ঠিতে Mars (${mars.sign}) আপনার Moon থেকে ভাব ${marsHouse}-এ আছে।`
          : `সক্রিয় নয় — জন্ম কুষ্ঠিতে Mars (${mars.sign}) আপনার Moon থেকে ভাব ${marsHouse}-এ আছে।`,
        mr: mangalPresent
          ? `सक्रिय — जन्म कुंडलीत Mars (${mars.sign}) तुमच्या Moon पासून भाव ${marsHouse} मध्ये आहे.`
          : `सक्रिय नाही — जन्म कुंडलीत Mars (${mars.sign}) तुमच्या Moon पासून भाव ${marsHouse} मध्ये आहे.`,
        ta: mangalPresent
          ? `உள்ளது — பிறப்பில் Mars (${mars.sign}) உங்கள் Moon-இலிருந்து பாவம் ${marsHouse}-இல் உள்ளது.`
          : `இல்லை — பிறப்பில் Mars (${mars.sign}) உங்கள் Moon-இலிருந்து பாவம் ${marsHouse}-இல் உள்ளது.`,
        gu: mangalPresent
          ? `સક્રિય — જન્મ કુંડળીમાં Mars (${mars.sign}) તમારા Moon થી ભાવ ${marsHouse} માં છે.`
          : `સક્રિય નથી — જન્મ કુંડળીમાં Mars (${mars.sign}) તમારા Moon થી ભાવ ${marsHouse} માં છે.`,
      }),
    },
    {
      id: 'kaal_sarp',
      name: 'Kaal Sarp Dosha',
      present: kaalSarpPresent,
      summary: pick(lang, {
        en: kaalSarpPresent
          ? `Present — All 7 classical planets sit on one side of Rahu (${rahu?.sign ?? '—'}) and Ketu.`
          : 'Not present — Planets are balanced outside the Rahu–Ketu axis.',
        hi: kaalSarpPresent
          ? `सक्रिय — सभी 7 मुख्य ग्रह Rahu (${rahu?.sign ?? '—'}) और Ketu के एक ही ओर स्थित हैं।`
          : 'सक्रिय नहीं — ग्रह Rahu–Ketu अक्ष के बाहर संतुलित हैं।',
        bn: kaalSarpPresent
          ? `সক্রিয় — ৭টি প্রধান গ্রহ Rahu (${rahu?.sign ?? '—'}) ও Ketu-এর এক পাশে রয়েছে।`
          : 'সক্রিয় নয় — গ্রহগুলো Rahu–Ketu অক্ষের বাইরে ভারসাম্যপূর্ণ।',
        mr: kaalSarpPresent
          ? `सक्रिय — सर्व ७ प्रमुख ग्रह Rahu (${rahu?.sign ?? '—'}) आणि Ketu च्या एकाच बाजूस आहेत.`
          : 'सक्रिय नाही — ग्रह Rahu–Ketu अक्षाबाहेर संतुलित आहेत.',
        ta: kaalSarpPresent
          ? `உள்ளது — 7 முக்கிய கிரகங்களும் Rahu (${rahu?.sign ?? '—'}) மற்றும் Ketu அச்சுக்கு ஒருபுறமே உள்ளன.`
          : 'இல்லை — கிரகங்கள் Rahu–Ketu அச்சுக்கு வெளியே சமநிலையில் உள்ளன.',
        gu: kaalSarpPresent
          ? `સક્રિય — બધા 7 મુખ્ય ગ્રહો Rahu (${rahu?.sign ?? '—'}) અને Ketu ની એક જ બાજુ છે.`
          : 'સક્રિય નથી — ગ્રહો Rahu–Ketu અક્ષની બહાર સંતુલિત છે.',
      }),
    },
    {
      id: 'sade_sati',
      name: 'Shani Sade Sati',
      present: sadeSatiActive,
      summary: pick(lang, {
        en: sadeSatiActive
          ? `Active (${sadeSatiPhase}) — Today’s Saturn (${skySaturnSign}) transits House ${saturnTransitHouse} from your Moon.`
          : `Inactive — Today’s Saturn (${skySaturnSign}) is in House ${saturnTransitHouse} from your Moon.`,
        hi: sadeSatiActive
          ? `सक्रिय (${sadeSatiPhase}) — आज Saturn (${skySaturnSign}) आपके Moon से भाव ${saturnTransitHouse} में हैं।`
          : `सक्रिय नहीं — आज Saturn (${skySaturnSign}) आपके Moon से भाव ${saturnTransitHouse} में हैं।`,
        bn: sadeSatiActive
          ? `সক্রিয় (${sadeSatiPhase}) — আজ Saturn (${skySaturnSign}) আপনার Moon থেকে ভাব ${saturnTransitHouse}-এ আছে।`
          : `সক্রিয় নয় — আজ Saturn (${skySaturnSign}) আপনার Moon থেকে ভাব ${saturnTransitHouse}-এ আছে।`,
        mr: sadeSatiActive
          ? `सक्रिय (${sadeSatiPhase}) — आज Saturn (${skySaturnSign}) तुमच्या Moon पासून भाव ${saturnTransitHouse} मध्ये आहे.`
          : `सक्रिय नाही — आज Saturn (${skySaturnSign}) तुमच्या Moon पासून भाव ${saturnTransitHouse} मध्ये आहे.`,
        ta: sadeSatiActive
          ? `செயலில் (${sadeSatiPhase}) — இன்று Saturn (${skySaturnSign}) உங்கள் Moon-இலிருந்து பாவம் ${saturnTransitHouse}-இல் உள்ளது.`
          : `இல்லை — இன்று Saturn (${skySaturnSign}) உங்கள் Moon-இலிருந்து பாவம் ${saturnTransitHouse}-இல் உள்ளது.`,
        gu: sadeSatiActive
          ? `સક્રિય (${sadeSatiPhase}) — આજે Saturn (${skySaturnSign}) તમારા Moon થી ભાવ ${saturnTransitHouse} માં છે.`
          : `સક્રિય નથી — આજે Saturn (${skySaturnSign}) તમારા Moon થી ભાવ ${saturnTransitHouse} માં છે.`,
      }),
    },
    {
      id: 'dhaiya',
      name: 'Shani Dhaiya (Panoti)',
      present: dhaiyaActive,
      summary: pick(lang, {
        en: dhaiyaActive
          ? `Active (${dhaiyaKind}) — Today’s Saturn (${skySaturnSign}) transits House ${saturnTransitHouse} from your Moon.`
          : `Inactive — Today’s Saturn (${skySaturnSign}) is in House ${saturnTransitHouse} (not 4th or 8th).`,
        hi: dhaiyaActive
          ? `सक्रिय (${dhaiyaKind}) — आज Saturn (${skySaturnSign}) आपके Moon से भाव ${saturnTransitHouse} में हैं।`
          : `सक्रिय नहीं — आज Saturn (${skySaturnSign}) भाव ${saturnTransitHouse} में हैं (4थे/8वें में नहीं)।`,
        bn: dhaiyaActive
          ? `সক্রিয় (${dhaiyaKind}) — আজ Saturn (${skySaturnSign}) ভাব ${saturnTransitHouse}-এ আছে।`
          : `সক্রিয় নয় — আজ Saturn (${skySaturnSign}) ভাব ${saturnTransitHouse}-এ (৪র্থ বা ৮মে নয়)।`,
        mr: dhaiyaActive
          ? `सक्रिय (${dhaiyaKind}) — आज Saturn (${skySaturnSign}) भाव ${saturnTransitHouse} मध्ये आहे.`
          : `सक्रिय नाही — आज Saturn (${skySaturnSign}) भाव ${saturnTransitHouse} मध्ये आहे (४थ्या/८व्या भावात नाही).`,
        ta: dhaiyaActive
          ? `செயலில் (${dhaiyaKind}) — இன்று Saturn (${skySaturnSign}) பாவம் ${saturnTransitHouse}-இல் உள்ளது.`
          : `இல்லை — இன்று Saturn (${skySaturnSign}) பாவம் ${saturnTransitHouse}-இல் உள்ளது (4 அல்லது 8 அல்ல).`,
        gu: dhaiyaActive
          ? `સક્રિય (${dhaiyaKind}) — આજે Saturn (${skySaturnSign}) ભાવ ${saturnTransitHouse} માં છે.`
          : `સક્રિય નથી — આજે Saturn (${skySaturnSign}) ભાવ ${saturnTransitHouse} માં છે (4થા/8મામાં નથી).`,
      }),
    },
    {
      id: 'pitra',
      name: 'Pitra Dosha',
      present: pitraPresent,
      summary: pick(lang, {
        en: pitraPresent
          ? `Present — Natal Sun shares ${sun.sign} with ${sunWithRahu ? 'Rahu' : 'Ketu'}, highlighting ancestral karmic duties.`
          : `Not present — Natal Sun (${sun.sign}) is separate from Rahu and Ketu.`,
        hi: pitraPresent
          ? `सक्रिय — जन्म Sun (${sun.sign}) ${sunWithRahu ? 'Rahu' : 'Ketu'} के साथ स्थित है।`
          : `सक्रिय नहीं — जन्म Sun (${sun.sign}) Rahu और Ketu से अलग है।`,
        bn: pitraPresent
          ? `সক্রিয় — জন্ম Sun (${sun.sign}) ${sunWithRahu ? 'Rahu' : 'Ketu'}-এর সাথে অবস্থান করছে।`
          : `সক্রিয় নয় — জন্ম Sun (${sun.sign}) Rahu ও Ketu থেকে আলাদা।`,
        mr: pitraPresent
          ? `सक्रिय — जन्म Sun (${sun.sign}) ${sunWithRahu ? 'Rahu' : 'Ketu'} सोबत आहे.`
          : `सक्रिय नाही — जन्म Sun (${sun.sign}) Rahu आणि Ketu पासून वेगळा आहे.`,
        ta: pitraPresent
          ? `உள்ளது — பிறப்பில் Sun (${sun.sign}) ${sunWithRahu ? 'Rahu' : 'Ketu'}-உடன் இணைந்துள்ளது.`
          : `இல்லை — பிறப்பில் Sun (${sun.sign}) Rahu, Ketu-இலிருந்து தனித்துள்ளது.`,
        gu: pitraPresent
          ? `સક્રિય — જન્મ Sun (${sun.sign}) ${sunWithRahu ? 'Rahu' : 'Ketu'} સાથે છે.`
          : `સક્રિય નથી — જન્મ Sun (${sun.sign}) Rahu અને Ketu થી અલગ છે.`,
      }),
    },
    {
      id: 'guru_chandal',
      name: 'Guru Chandal Dosha',
      present: guruChandalPresent,
      summary: pick(lang, {
        en: guruChandalPresent
          ? `Present — Natal Jupiter shares ${jupiter?.sign ?? '—'} with ${guruRahu ? 'Rahu' : 'Ketu'}; stay grounded around big advice & shortcuts.`
          : `Not present — Natal Jupiter (${jupiter?.sign ?? '—'}) is free of Rahu/Ketu conjunction.`,
        hi: guruChandalPresent
          ? `सक्रिय — जन्म Jupiter (${jupiter?.sign ?? '—'}) ${guruRahu ? 'Rahu' : 'Ketu'} के साथ है; बड़े फैसलों में विवेक रखें।`
          : `सक्रिय नहीं — जन्म Jupiter (${jupiter?.sign ?? '—'}) Rahu/Ketu से मुक्त है।`,
        bn: guruChandalPresent
          ? `সক্রিয় — জন্ম Jupiter (${jupiter?.sign ?? '—'}) ${guruRahu ? 'Rahu' : 'Ketu'}-এর সাথে যুক্ত।`
          : `সক্রিয় নয় — জন্ম Jupiter (${jupiter?.sign ?? '—'}) Rahu/Ketu মুক্ত।`,
        mr: guruChandalPresent
          ? `सक्रिय — जन्म Jupiter (${jupiter?.sign ?? '—'}) ${guruRahu ? 'Rahu' : 'Ketu'} सोबत आहे.`
          : `सक्रिय नाही — जन्म Jupiter (${jupiter?.sign ?? '—'}) Rahu/Ketu मुक्त आहे.`,
        ta: guruChandalPresent
          ? `உள்ளது — பிறப்பில் Jupiter (${jupiter?.sign ?? '—'}) ${guruRahu ? 'Rahu' : 'Ketu'}-உடன் உள்ளது.`
          : `இல்லை — பிறப்பில் Jupiter (${jupiter?.sign ?? '—'}) Rahu/Ketu இணைப்பில் இல்லை.`,
        gu: guruChandalPresent
          ? `સક્રિય — જન્મ Jupiter (${jupiter?.sign ?? '—'}) ${guruRahu ? 'Rahu' : 'Ketu'} સાથે છે.`
          : `સક્રિય નથી — જન્મ Jupiter (${jupiter?.sign ?? '—'}) Rahu/Ketu થી મુક્ત છે.`,
      }),
    },
    {
      id: 'grahan',
      name: 'Grahan Dosha',
      present: grahanPresent,
      summary: pick(lang, {
        en: grahanPresent
          ? `Present — Natal ${pitraPresent && moonWithNode ? 'Sun & Moon share' : pitraPresent ? 'Sun shares' : 'Moon shares'} a sign with Rahu or Ketu (eclipse energy).`
          : 'Not present — Neither Sun nor Moon is conjunct Rahu or Ketu.',
        hi: grahanPresent
          ? 'सक्रिय — जन्म Sun या Moon Rahu/Ketu के साथ स्थित है (ग्रहण योग)।'
          : 'सक्रिय नहीं — Sun और Moon दोनों Rahu/Ketu से अलग हैं।',
        bn: grahanPresent
          ? 'সক্রিয় — জন্ম Sun বা Moon Rahu/Ketu-এর সাথে যুক্ত (গ্রহণ দোষ)।'
          : 'সক্রিয় নয় — Sun ও Moon উভয়ই Rahu/Ketu থেকে আলাদা।',
        mr: grahanPresent
          ? 'सक्रिय — जन्म Sun किंवा Moon Rahu/Ketu सोबत आहे (ग्रहण दोष).'
          : 'सक्रिय नाही — Sun आणि Moon दोघेही Rahu/Ketu पासून वेगळे आहेत.',
        ta: grahanPresent
          ? 'உள்ளது — பிறப்பில் Sun அல்லது Moon Rahu/Ketu-உடன் இணைந்துள்ளது.'
          : 'இல்லை — Sun மற்றும் Moon இரண்டும் Rahu/Ketu-இலிருந்து தனித்துள்ளன.',
        gu: grahanPresent
          ? 'સક્રિય — જન્મ Sun અથવા Moon Rahu/Ketu સાથે છે (ગ્રહણ દોષ).'
          : 'સક્રિય નથી — Sun અને Moon બંને Rahu/Ketu થી અલગ છે.',
      }),
    },
    {
      id: 'vish',
      name: 'Vish Dosha',
      present: vishPresent,
      summary: pick(lang, {
        en: vishPresent
          ? `Present — Natal Moon and Saturn share ${moonSign}; balance self-doubt with steady emotional routines.`
          : `Not present — Natal Moon (${moonSign}) and Saturn (${saturn?.sign ?? '—'}) are in different signs.`,
        hi: vishPresent
          ? `सक्रिय — जन्म Moon और Saturn दोनों ${moonSign} में हैं; आत्म-संदेह के बजाय नियमित दिनचर्या रखें।`
          : `सक्रिय नहीं — Moon (${moonSign}) और Saturn (${saturn?.sign ?? '—'}) अलग राशियों में हैं।`,
        bn: vishPresent
          ? `সক্রিয় — জন্ম Moon ও Saturn একই রাশিতে (${moonSign}) রয়েছে।`
          : `সক্রিয় নয় — Moon (${moonSign}) ও Saturn (${saturn?.sign ?? '—'}) আলাদা রাশিতে আছে।`,
        mr: vishPresent
          ? `सक्रिय — जन्म Moon आणि Saturn दोन्ही ${moonSign} मध्ये आहेत.`
          : `सक्रिय नाही — Moon (${moonSign}) आणि Saturn (${saturn?.sign ?? '—'}) वेगळ्या राशींत आहेत.`,
        ta: vishPresent
          ? `உள்ளது — பிறப்பில் Moon மற்றும் Saturn இரண்டும் ${moonSign}-இல் உள்ளன.`
          : `இல்லை — Moon (${moonSign}) மற்றும் Saturn (${saturn?.sign ?? '—'}) வெவ்வேறு ராசிகளில் உள்ளன.`,
        gu: vishPresent
          ? `સક્રિય — જન્મ Moon અને Saturn બંને ${moonSign} માં છે.`
          : `સક્રિય નથી — Moon (${moonSign}) અને Saturn (${saturn?.sign ?? '—'}) અલગ રાશિઓમાં છે.`,
      }),
    },
    {
      id: 'angarak',
      name: 'Angarak Dosha',
      present: angarakPresent,
      summary: pick(lang, {
        en: angarakPresent
          ? `Present — Natal Mars shares ${mars.sign} with Rahu or Ketu; channel intense drive calmly before reacting.`
          : `Not present — Natal Mars (${mars.sign}) is separate from Rahu and Ketu.`,
        hi: angarakPresent
          ? `सक्रिय — जन्म Mars (${mars.sign}) Rahu या Ketu के साथ है; प्रतिक्रिया से पहले धैर्य रखें।`
          : `सक्रिय नहीं — जन्म Mars (${mars.sign}) Rahu और Ketu से अलग है।`,
        bn: angarakPresent
          ? `সক্রিয় — জন্ম Mars (${mars.sign}) Rahu বা Ketu-এর সাথে যুক্ত।`
          : `সক্রিয় নয় — জন্ম Mars (${mars.sign}) Rahu ও Ketu থেকে আলাদা।`,
        mr: angarakPresent
          ? `सक्रिय — जन्म Mars (${mars.sign}) Rahu किंवा Ketu सोबत आहे.`
          : `सक्रिय नाही — जन्म Mars (${mars.sign}) Rahu आणि Ketu पासून वेगळा आहे.`,
        ta: angarakPresent
          ? `உள்ளது — பிறப்பில் Mars (${mars.sign}) Rahu அல்லது Ketu-உடன் இணைந்துள்ளது.`
          : `இல்லை — பிறப்பில் Mars (${mars.sign}) Rahu, Ketu-இலிருந்து தனித்துள்ளது.`,
        gu: angarakPresent
          ? `સક્રિય — જન્મ Mars (${mars.sign}) Rahu અથવા Ketu સાથે છે.`
          : `સક્રિય નથી — જન્મ Mars (${mars.sign}) Rahu અને Ketu થી અલગ છે.`,
      }),
    },
    {
      id: 'kemadruma',
      name: 'Kemadruma Dosha',
      present: kemadrumaPresent,
      summary: pick(lang, {
        en: kemadrumaPresent
          ? `Present — No supporting planet sits in House 2 or 12 from your Moon (${moonSign}); build strong personal support systems.`
          : `Not present — Your Moon (${moonSign}) is supported by ${flankingPlanets.map((p) => p.name).join(', ')} in House 2/12.`,
        hi: kemadrumaPresent
          ? `सक्रिय — आपके Moon (${moonSign}) से दूसरे या 12वें भाव में कोई सहायक ग्रह नहीं है।`
          : `सक्रिय नहीं — आपका Moon (${moonSign}) भाव 2/12 में ${flankingPlanets.map((p) => p.name).join(', ')} से समर्थित है।`,
        bn: kemadrumaPresent
          ? `সক্রিয় — আপনার Moon (${moonSign}) থেকে ২য় বা ১২তম ভাবে কোনো সহায়ক গ্রহ নেই।`
          : `সক্রিয় নয় — আপনার Moon (${moonSign}) ${flankingPlanets.map((p) => p.name).join(', ')} দ্বারা সমর্থিত।`,
        mr: kemadrumaPresent
          ? `सक्रिय — तुमच्या Moon (${moonSign}) पासून २ किंवा १२ व्या भावात सहाय्यक ग्रह नाही.`
          : `सक्रिय नाही — तुमचा Moon (${moonSign}) ${flankingPlanets.map((p) => p.name).join(', ')} ने समर्थित आहे.`,
        ta: kemadrumaPresent
          ? `உள்ளது — உங்கள் Moon (${moonSign})-இலிருந்து 2 அல்லது 12-ஆம் பாவத்தில் துணை கிரகம் இல்லை.`
          : `இல்லை — உங்கள் Moon (${moonSign}) ${flankingPlanets.map((p) => p.name).join(', ')} ஆதரவுடன் உள்ளது.`,
        gu: kemadrumaPresent
          ? `સક્રિય — તમારા Moon (${moonSign}) થી 2જા કે 12મા ભાવમાં કોઈ સહાયક ગ્રહ નથી.`
          : `સક્રિય નથી — તમારો Moon (${moonSign}) ${flankingPlanets.map((p) => p.name).join(', ')} થી સમર્થિત છે.`,
      }),
    },
  ];

  const activeDoshaCount = doshas.filter((d) => d.present).length;
  return { doshas, activeDoshaCount };
}
