import {
  getZodiacSignById,
  ORDERED_ZODIAC_SIGNS,
  ZodiacElement,
  ZodiacSignId,
  ZodiacSignInfo,
} from './zodiac';

export type SignGender = 'male' | 'female' | 'nonbinary';

export interface BondScore {
  key: 'lovers' | 'friends' | 'family' | 'boss' | 'colleague' | 'business';
  label: string;
  emoji: string;
  score: number;
  note: string;
}

export interface CompatibilityResult {
  score: number;
  headline: string;
  strengths: string;
  watchOut: string;
  greenFlags: string[];
  redFlags: string[];
  bestDateIdea: string;
  conflictStyle: string;
  bondScores: BondScore[];
  genderDynamic?: string;
}

type CompatLang = 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';

const BOND_LABELS: Record<CompatLang, Record<BondScore['key'], string>> = {
  en: {
    lovers: 'Partner / Lover',
    friends: 'Friends',
    family: 'Family',
    boss: 'Boss / Career',
    colleague: 'Colleague',
    business: 'Co-Founder / Biz',
  },
  hi: {
    lovers: 'पार्टनर / प्रेमी',
    friends: 'दोस्ती',
    family: 'परिवार',
    boss: 'बॉस / करियर',
    colleague: 'सहकर्मी',
    business: 'बिज़नेस',
  },
  bn: {
    lovers: 'পার্টনার / প্রেম',
    friends: 'বন্ধুত্ব',
    family: 'পরিবার',
    boss: 'বস / ক্যারিয়ার',
    colleague: 'সহকর্মী',
    business: 'ব্যবসা',
  },
  mr: {
    lovers: 'जोडीदार / प्रेम',
    friends: 'मैत्री',
    family: 'कुटुंब',
    boss: 'बॉस / करिअर',
    colleague: 'सहकारी',
    business: 'व्यवसाय',
  },
  ta: {
    lovers: 'துணை / காதல்',
    friends: 'நட்பு',
    family: 'குடும்பம்',
    boss: 'மேலதிகாரி / தொழில்',
    colleague: 'சக ஊழியர்',
    business: 'வணிகம்',
  },
  gu: {
    lovers: 'પાર્ટનર / પ્રેમ',
    friends: 'મિત્રતા',
    family: 'પરિવાર',
    boss: 'બોસ / કારકિર્દી',
    colleague: 'સહકર્મી',
    business: 'બિઝનેસ',
  },
};

function clampScore(value: number): number {
  return Math.min(100, Math.max(20, Math.round(value)));
}

function stablePairHash(a: string, b: string): number {
  const key = a <= b ? `${a}|${b}` : `${b}|${a}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getSignWheelDistance(aId: ZodiacSignId, bId: ZodiacSignId): number {
  const idxA = ORDERED_ZODIAC_SIGNS.findIndex((s) => s.id === aId);
  const idxB = ORDERED_ZODIAC_SIGNS.findIndex((s) => s.id === bId);
  if (idxA < 0 || idxB < 0) return 5;
  const diff = (idxA - idxB + 12) % 12;
  return Math.min(diff, 12 - diff);
}

function buildSignBondScores(
  a: ZodiacSignInfo,
  b: ZodiacSignInfo,
  baseScore: number,
  kind: 'mirror' | 'same' | 'complementary' | 'modality' | 'contrast',
  lang: CompatLang
): BondScore[] {
  const labels = BOND_LABELS[lang];
  const L = (vals: Record<CompatLang, string>) => vals[lang];
  let deltas = { lovers: 0, friends: 0, work: 0, family: 0 };
  let notes = {
    lovers: L({
      en: 'Opposites spark curiosity',
      hi: 'अलग अंदाज़ में आकर्षण',
      bn: 'ভিন্ন ধরনেই আকর্ষণ',
      mr: 'वेगळेपणात आकर्षण',
      ta: 'வேறுபாட்டில் ஈர்ப்பு',
      gu: 'અલગ અંદાજમાં આકર્ષણ',
    }),
    friends: L({
      en: 'Fresh perspectives together',
      hi: 'एक-दूसरे से नई सीख',
      bn: 'একে অপরের থেকে নতুন শেখা',
      mr: 'एकमेकांकडून नवी शिकवण',
      ta: 'புதிய பார்வைகள் கிடைக்கும்',
      gu: 'એકબીજા પાસેથી નવી શીખ',
    }),
    work: L({
      en: 'Balanced strengths',
      hi: 'संतुलित कौशल',
      bn: 'ভারসাম্যপূর্ণ দক্ষতা',
      mr: 'संतुलित कौशल्ये',
      ta: 'சமநிலையான திறமைகள்',
      gu: 'સંતુલિત કુશળતા',
    }),
    family: L({
      en: 'Needs clear routines',
      hi: 'स्पष्ट दिनचर्या ज़रूरी',
      bn: 'স্পষ্ট রুটিন দরকার',
      mr: 'स्पष्ट सवयी आवश्यक',
      ta: 'தெளிவான ஒழுக்கம் அவசியம்',
      gu: 'સ્પષ્ટ દિનચર્યા જરૂરી',
    }),
  };

  if (kind === 'mirror') {
    deltas = { lovers: 0, friends: 8, work: -4, family: 2 };
    notes = {
      lovers: L({
        en: 'Feels like dating your twin',
        hi: 'अपने ही रूप जैसा रिश्ता',
        bn: 'নিজেরই প্রতিচ্ছবির মতো',
        mr: 'स्वतःसारखेच नाते',
        ta: 'உங்களைப் போன்றே உணர்வு',
        gu: 'પોતાના જેવું જ સંબંધ',
      }),
      friends: L({
        en: 'Chaos & comfort buddies',
        hi: 'हर प्लान के बेस्ट पार्टनर',
        bn: 'সব প্ল্যানের সেরা সঙ্গী',
        mr: 'प्रत्येक प्लॅनचे बेस्ट पार्टनर',
        ta: 'எல்லா திட்டத்திற்கும் சிறந்த தோழர்',
        gu: 'દરેક પ્લાનના બેસ્ટ સાથી',
      }),
      work: L({
        en: 'Two bosses, same ego',
        hi: 'निर्णयों में टकराव संभव',
        bn: 'সিদ্ধান্তে মতভেদ হতে পারে',
        mr: 'निर्णयात टक्कर होऊ शकते',
        ta: 'முடிவுகளில் மோதல் வரலாம்',
        gu: 'નિર્ણયમાં ટક્કર થઈ શકે',
      }),
      family: L({
        en: 'Unspoken loyalty at home',
        hi: 'बिना कहे मजबूत साथ',
        bn: 'না বলতেই দৃঢ় সমর্থন',
        mr: 'न बोलताच भक्कम साथ',
        ta: 'சொல்லாமலேயே ஆதரவு',
        gu: 'કહ્યા વગર મજબૂત સાથ',
      }),
    };
  } else if (kind === 'same') {
    const el = a.element;
    deltas =
      el === 'Fire'
        ? { lovers: 4, friends: 6, work: -2, family: -4 }
        : el === 'Earth'
          ? { lovers: 0, friends: -2, work: 6, family: 6 }
          : el === 'Air'
            ? { lovers: -2, friends: 6, work: 4, family: -2 }
            : { lovers: 4, friends: 2, work: -4, family: 6 };
    notes = {
      lovers: L({
        en: el === 'Fire' ? 'High spark, zero boredom' : el === 'Water' ? 'Deep emotional bond' : 'Effortless chemistry',
        hi: 'सहज और गहरी केमिस्ट्री',
        bn: 'সহজ ও গভীর কেমিস্ট্রি',
        mr: 'सहज आणि गहिरी केमिस्ट्री',
        ta: 'இயற்கையான ஈர்ப்பு',
        gu: 'સહજ અને ઊંડી કેમિસ્ટ્રી',
      }),
      friends: L({
        en: 'Same vibe, easy hangout',
        hi: 'एक जैसा मिज़ाज',
        bn: 'একই মেজাজ ও আড্ডা',
        mr: 'एकसारखा मूड',
        ta: 'ஒரே மனநிலை',
        gu: 'એકસરખો મિજાજ',
      }),
      work: L({
        en: el === 'Earth' ? 'Unstoppable planners' : 'Shared work rhythm',
        hi: 'काम में अच्छा तालमेल',
        bn: 'কাজে দারুণ তালমিল',
        mr: 'कामात छान ताळमेळ',
        ta: 'வேலையில் நல்ல ஒத்திசைவு',
        gu: 'કામમાં સરસ તાલમેલ',
      }),
      family: L({
        en: el === 'Water' || el === 'Earth' ? 'Feels like home instantly' : 'Fun, loud, lively bond',
        hi: 'घर जैसा अपनापन',
        bn: 'ঘরের মতো উষ্ণতা',
        mr: 'घरच्यासारखी आपुलकी',
        ta: 'வீட்டு அரவணைப்பு',
        gu: 'ઘર જેવી લાગણી',
      }),
    };
  } else if (kind === 'complementary') {
    const isFireAir = a.element === 'Fire' || a.element === 'Air';
    deltas = isFireAir
      ? { lovers: 5, friends: 7, work: 0, family: -3 }
      : { lovers: 4, friends: 1, work: 5, family: 6 };
    notes = {
      lovers: L({
        en: isFireAir ? 'Instant spark & playful banter' : 'Grounded, loyal romance',
        hi: 'मज़बूत और आकर्षक जोड़ी',
        bn: 'আকর্ষণীয় ও ভরসাযোগ্য জুটি',
        mr: 'आकर्षक आणि विश्वासू जोडी',
        ta: 'வலுவான ஈர்ப்பு',
        gu: 'આકર્ષક અને વિશ્વાસુ જોડી',
      }),
      friends: L({
        en: isFireAir ? 'Main-character duo energy' : 'Show-up-for-you loyalty',
        hi: 'हमेशा साथ देने वाली दोस्ती',
        bn: 'সব সময় পাশে থাকা বন্ধুত্ব',
        mr: 'नेहमी सोबत राहणारी मैत्री',
        ta: 'என்றும் துணை நிற்கும் நட்பு',
        gu: 'હંમેશા સાથ આપતી મિત્રતા',
      }),
      work: L({
        en: isFireAir ? 'Big ideas, needs a finisher' : 'Smart strategy + execution',
        hi: 'विचार और मेहनत का बढ़िया मेल',
        bn: 'আইডিয়া ও পরিশ্রমের দারুণ মিল',
        mr: 'कल्पना आणि कृतीचा मेळ',
        ta: 'யோசனையும் செயலும் இணையும்',
        gu: 'વિચાર અને મહેનતનો મેળ',
      }),
      family: L({
        en: isFireAir ? 'Thrives on space & honesty' : 'Warm, stable safe harbor',
        hi: 'आपसी भरोसे से मज़बूत',
        bn: 'পারস্পরিক বিশ্বাসে দৃঢ়',
        mr: 'विश्वासातून घट्ट नाते',
        ta: 'நம்பிக்கையால் வலிமை',
        gu: 'પરસ્પર વિશ્વાસથી મજબૂત',
      }),
    };
  } else if (kind === 'modality') {
    deltas = { lovers: 3, friends: -3, work: 8, family: -5 };
    notes = {
      lovers: L({
        en: 'Passionate highs & lows',
        hi: 'तीव्र आकर्षण और ऊर्जा',
        bn: 'প্রবল আকর্ষণ ও আবেগ',
        mr: 'तीव्र आकर्षण आणि ऊर्जा',
        ta: 'தீவிரமான ஈர்ப்பு',
        gu: 'તીવ્ર આકર્ષણ અને ઊર્જા',
      }),
      friends: L({
        en: 'Honest, no-sugarcoat crew',
        hi: 'सीधी और सच्ची दोस्ती',
        bn: 'সোজাসাপ্টা ও খাঁটি বন্ধুত্ব',
        mr: 'स्पष्ट आणि खरी मैत्री',
        ta: 'நேர்மையான நட்பு',
        gu: 'સીધી અને સાચી મિત્રતા',
      }),
      work: L({
        en: 'Power-duo ambition',
        hi: 'साथ में बड़े लक्ष्य साधें',
        bn: 'একসাথে বড় লক্ষ্য পূরণ',
        mr: 'एकत्र मोठी ध्येये गाठा',
        ta: 'பெரிய இலக்குகளை அடைவீர்',
        gu: 'સાથે મોટા લક્ષ્યો પાર કરો',
      }),
      family: L({
        en: 'Respect each other’s turf',
        hi: 'व्यक्तिगत स्पेस ज़रूरी',
        bn: 'নিজস্ব পরিসর জরুরি',
        mr: 'खाजगी जागा आवश्यक',
        ta: 'தனிப்பட்ட இடைவெளி முக்கியம்',
        gu: 'અંગત સ્પેસ જરૂરી',
      }),
    };
  }

  const bossDelta =
    kind === 'modality'
      ? -6
      : kind === 'mirror'
        ? -5
        : a.quality === 'Cardinal' && b.quality === 'Mutable'
          ? 6
          : a.element === 'Earth' || b.element === 'Earth'
            ? 3
            : -1;
  const colleagueDelta =
    kind === 'complementary'
      ? 4
      : kind === 'same'
        ? 3
        : kind === 'modality'
          ? 2
          : 1;
  const businessDelta =
    kind === 'modality'
      ? 7
      : a.element === 'Earth' && b.element === 'Earth'
        ? 8
        : kind === 'complementary'
          ? 5
          : kind === 'mirror'
            ? -3
            : 2;

  const bossNote = L({
    en:
      bossDelta >= 3
        ? 'Clear expectations & mutual respect'
        : bossDelta <= -4
          ? 'Power struggles if roles blur'
          : 'Works best with written goals',
    hi:
      bossDelta >= 3
        ? 'स्पष्ट लक्ष्य और आपसी सम्मान'
        : bossDelta <= -4
          ? 'भूमिका साफ न हो तो टकराव'
          : 'लिखित लक्ष्य से काम आसान',
    bn:
      bossDelta >= 3
        ? 'স্পষ্ট লক্ষ্য ও সম্মান'
        : bossDelta <= -4
          ? 'দায়িত্বে দ্বন্দ্ব হতে পারে'
          : 'লিখিত পরিকল্পনায় ভালো',
    mr:
      bossDelta >= 3
        ? 'स्पष्ट ध्येय आणि आदर'
        : bossDelta <= -4
          ? 'अधिकारावरून मतभेद शक्य'
          : 'लेखी नियोजनाने चांगले',
    ta:
      bossDelta >= 3
        ? 'தெளிவான இலக்கு & மரியாதை'
        : bossDelta <= -4
          ? 'பொறுப்பில் மோதல் வரலாம்'
          : 'எழுத்துப்பூர்வ திட்டம் நலம்',
    gu:
      bossDelta >= 3
        ? 'સ્પષ્ટ લક્ષ્ય અને સન્માન'
        : bossDelta <= -4
          ? 'भूमिका સ્પષ્ટ ન હોય તો ટક્કર'
          : 'લેખિત લક્ષ્યથી સરળતા',
  });

  const colleagueNote = L({
    en:
      colleagueDelta >= 3
        ? 'Smooth team sync & zero drama'
        : 'Divide tasks early to avoid overlap',
    hi: colleagueDelta >= 3 ? 'बढ़िया टीमवर्क और तालमेल' : 'काम की ज़िम्मेदारी पहले बांटें',
    bn: colleagueDelta >= 3 ? 'দারুণ টিমওয়ার্ক ও সমন্বয়' : 'কাজের ভাগ আগেই করুন',
    mr: colleagueDelta >= 3 ? 'छान टीमवर्क आणि समन्वय' : 'कामाची वाटणी आधी करा',
    ta: colleagueDelta >= 3 ? 'நல்ல குழு ஒற்றுமை' : 'வேலைகளை முன்பே பிரியுங்கள்',
    gu: colleagueDelta >= 3 ? 'સરસ ટીમવર્ક અને તાલમેલ' : 'કામની વહેંચણી પહેલા કરો',
  });

  const businessNote = L({
    en:
      businessDelta >= 5
        ? 'Strong co-founder balance'
        : businessDelta < 0
          ? 'Same blind spots — add a third voice'
          : 'Define money & equity rules early',
    hi:
      businessDelta >= 5
        ? 'मज़बूत बिज़नेस साझेदारी'
        : businessDelta < 0
          ? 'फैसलों में तीसरे की राय लें'
          : 'शुरुआत में हिसाब-किताब साफ रखें',
    bn:
      businessDelta >= 5
        ? 'দৃঢ় ব্যবসায়িক অংশীদারিত্ব'
        : businessDelta < 0
          ? 'সিদ্ধান্তে তৃতীয় মত নিন'
          : 'আর্থিক নিয়ম আগেই ঠিক করুন',
    mr:
      businessDelta >= 5
        ? 'भक्कम व्यावसायिक भागीदारी'
        : businessDelta < 0
          ? 'तिसऱ्या तज्ञाचा सल्ला घ्या'
          : 'आर्थिक नियम आधी ठरवा',
    ta:
      businessDelta >= 5
        ? 'வலுவான வணிகக் கூட்டணி'
        : businessDelta < 0
          ? 'மூன்றாவது ஆலோசனை நலம்'
          : 'பண விதிகளை முன்பே வகுக்கவும்',
    gu:
      businessDelta >= 5
        ? 'મજબૂત બિઝનેસ ભાગીદારી'
        : businessDelta < 0
          ? 'ત્રીજો અભિપ્રાય ઉપયોગી'
          : 'નાણાકીય નિયમો પહેલા નક્કી કરો',
  });

  return [
    { key: 'lovers', label: labels.lovers, emoji: '❤️', score: clampScore(baseScore + deltas.lovers), note: notes.lovers },
    { key: 'friends', label: labels.friends, emoji: '🤝', score: clampScore(baseScore + deltas.friends), note: notes.friends },
    { key: 'family', label: labels.family, emoji: '🏠', score: clampScore(baseScore + deltas.family), note: notes.family },
    { key: 'boss', label: labels.boss, emoji: '👔', score: clampScore(baseScore + bossDelta), note: bossNote },
    { key: 'colleague', label: labels.colleague, emoji: '💼', score: clampScore(baseScore + colleagueDelta), note: colleagueNote },
    { key: 'business', label: labels.business, emoji: '🚀', score: clampScore(baseScore + businessDelta), note: businessNote },
  ];
}

function buildMulankBondScores(baseScore: number, lang: CompatLang): BondScore[] {
  const labels = BOND_LABELS[lang];
  const high = baseScore >= 72;
  return [
    {
      key: 'lovers',
      label: labels.lovers,
      emoji: '❤️',
      score: clampScore(baseScore + (high ? 3 : -2)),
      note: lang === 'en' ? (high ? 'Natural warmth & devotion' : 'Strong pull, pace yourself') : '',
    },
    {
      key: 'friends',
      label: labels.friends,
      emoji: '🤝',
      score: clampScore(baseScore + (high ? 5 : 2)),
      note: lang === 'en' ? (high ? 'Easy trust & loyalty' : 'Learn from each other') : '',
    },
    {
      key: 'family',
      label: labels.family,
      emoji: '🏠',
      score: clampScore(baseScore + (high ? 4 : -3)),
      note: lang === 'en' ? (high ? 'Calm, dependable support' : 'Boundaries keep harmony') : '',
    },
    {
      key: 'boss',
      label: labels.boss,
      emoji: '👔',
      score: clampScore(baseScore + (high ? 2 : -5)),
      note: lang === 'en' ? (high ? 'Mutual respect & guidance' : 'Needs clear deadlines') : '',
    },
    {
      key: 'colleague',
      label: labels.colleague,
      emoji: '💼',
      score: clampScore(baseScore + (high ? 3 : 2)),
      note: lang === 'en' ? (high ? 'Smooth shared goals' : 'Contrasting skills click') : '',
    },
    {
      key: 'business',
      label: labels.business,
      emoji: '🚀',
      score: clampScore(baseScore + (high ? 4 : 5)),
      note: lang === 'en' ? (high ? 'Aligned long-term vision' : 'Balance risk & execution') : '',
    },
  ];
}

function buildSignFlags(
  a: ZodiacSignInfo,
  b: ZodiacSignInfo,
  kind: 'mirror' | 'same' | 'complementary' | 'modality' | 'contrast',
  lang: CompatLang
): Pick<CompatibilityResult, 'greenFlags' | 'redFlags' | 'bestDateIdea' | 'conflictStyle'> {
  const L = <T,>(vals: Record<CompatLang, T>): T => vals[lang];
  if (kind === 'mirror') {
    return {
      greenFlags: L({
        en: ['Instant inside jokes & unspoken comfort', 'Low-key same energy level on plans & texting'],
        hi: ['बिना कहे एक-दूसरे की बात समझना', 'प्लान और बातचीत की एक जैसी ऊर्जा'],
        bn: ['না বলতেই একে অপরকে বুঝে নেওয়া', 'পরিকল্পনা ও আড্ডায় সমান ছন্দ'],
        mr: ['न बोलताच एकमेकांना समजून घेणे', 'नियोजन आणि गप्पांची समान ऊर्जा'],
        ta: ['சொல்லாமலேயே புரிந்து கொள்ளும் நெருக்கம்', 'திட்டங்களிலும் பேச்சிலும் ஒரே வேகம்'],
        gu: ['કહ્યા વગર એકબીજાને સમજવું', 'પ્લાન અને વાતોમાં સમાન ઊર્જા'],
      }),
      redFlags: L({
        en: ['Both refuse to text first after a disagreement', 'Mirroring each other’s stubborn moods'],
        hi: ['बहस के बाद दोनों का पहले पहल करने से बचना', 'एक जैसी ज़िद का आपस में टकराना'],
        bn: ['ঝগড়ার পর দুজনেই আগে কথা বলতে না চাওয়া', 'একই ধরনের জেদ বেড়ে যাওয়া'],
        mr: ['वादानंतर दोघेही आधी पुढाकार न घेणे', 'सारख्या हट्टीपणाची टक्कर'],
        ta: ['வாக்குவாதத்திற்குப் பின் இருவரும் முதலில் பேசத் தயங்குதல்', 'இருவரின் பிடிவாதமும் மோதுதல்'],
        gu: ['ઝઘડા પછી બંનેનું પહેલા વાત ન કરવું', 'એકસરખી જીદની ટક્કર'],
      }),
      bestDateIdea: L({
        en: `Anything competitive or nostalgic—arcade night or favorite childhood spot`,
        hi: 'मज़ेदार गेम नाइट या कोई पुरानी पसंदीदा जगह',
        bn: 'মজার গেম নাইট বা প্রিয় পুরোনো কোনো জায়গা',
        mr: 'मजेदार गेम नाईट किंवा आवडते जुने ठिकाण',
        ta: 'விளையாட்டு இரவு அல்லது பிடித்த பழைய இடம்',
        gu: 'મજેદાર ગેમ નાઈટ અથવા મનપસંદ જૂની જગ્યા',
      }),
      conflictStyle: L({
        en: 'Feels like debating your twin—call a 15-minute reset before continuing.',
        hi: 'अपने ही रूप से बहस जैसा—15 मिनट रुककर फिर शांति से बात करें।',
        bn: 'নিজেরই প্রতিচ্ছবির সাথে তর্কের মতো—১৫ মিনিট বিরতি নিয়ে কথা বলুন।',
        mr: 'स्वतःशीच वाद घातल्यासारखे—१५ मिनिटे थांबून बोला.',
        ta: 'உங்களையே எதிர்ப்பது போல் இருக்கும்—15 நிமிடம் இடைவெளி எடுத்துப் பேசுங்கள்.',
        gu: 'પોતાની સાથે જ દલીલ જેવું—15 મિનિટ વિરામ લઈને વાત કરો.',
      }),
    };
  }
  if (kind === 'same') {
    return {
      greenFlags: L({
        en: [`Shared ${a.element} rhythm makes dating feel effortless`, 'You validate each other’s instincts naturally'],
        hi: [`समान ${a.element} स्वभाव से रिश्ता सहज लगता है`, 'एक-दूसरे की भावनाओं को तुरंत समझना'],
        bn: [`একই ${a.element} স্বভাবে সম্পর্ক সহজ মনে হয়`, 'একে অপরের অনুভূতিকে স্বাভাবিকভাবে সম্মান করা'],
        mr: [`समान ${a.element} स्वभावामुळे नाते सहज वाटते`, 'एकमेकांच्या भावना लगेच समजणे'],
        ta: [`ஒரே ${a.element} குணத்தால் உறவு எளிதாக உணரும்`, 'ஒருவரின் உணர்வை மற்றவர் உடனே புரிதல்'],
        gu: [`સમાન ${a.element} સ્વભાવથી સંબંધ સહજ લાગે છે`, 'એકબીજાની લાગણીને તરત સમજવી'],
      }),
      redFlags: L({
        en: ['Same blind spots can keep problems unchallenged', 'One moves faster while the other holds back'],
        hi: ['एक जैसी कमज़ोरियां बार-बार दोहराई जाना', 'एक की तेज़ रफ्तार और दूसरे का झिझकना'],
        bn: ['একই দুর্বলতাগুলো বারবার ফিরে আসা', 'সিদ্ধান্ত নেওয়ার গতিতে পার্থক্য'],
        mr: ['समान त्रुटी वारंवार समोर येणे', 'निर्णय घेण्याच्या वेगात फरक'],
        ta: ['ஒரே மாதிரியான குறைகள் திரும்பத் திரும்ப வருதல்', 'முடிவு எடுக்கும் வேகத்தில் மாறுபாடு'],
        gu: ['એકસરખી ખામીઓ વારંવાર આવવી', 'નિર્ણય લેવાની ગતિમાં તફાવત'],
      }),
      bestDateIdea: L({
        en:
          a.element === 'Fire'
            ? 'Spontaneous road trip or live music gig'
            : a.element === 'Earth'
              ? 'Slow dinner date, cooking together, or coffee crawl'
              : a.element === 'Air'
                ? 'Late-night drive, bookstore stroll, or trivia night'
                : 'Sunset beach/rooftop talk or cozy movie marathon',
        hi: 'शांति भरी कॉफ़ी डेट, म्यूज़िक नाइट या लंबी ड्राइव',
        bn: 'নিরিবিলি কফি ডেট, মিউজিক নাইট বা লং ড্রাইভ',
        mr: 'शांत कॉफी डेट, म्युझिक नाईट किंवा लांबची ड्राइव्ह',
        ta: 'அமைதியான காபி டேட், இசை இரவு அல்லது நீண்ட பயணம்',
        gu: 'શાંત કોફી ડેટ, મ્યુઝિક નાઈટ અથવા લોંગ ડ્રાઈવ',
      }),
      conflictStyle: L({
        en: 'You argue the same way—say what you actually need instead of hinting.',
        hi: 'दोनों का तरीका एक है—इशारों की जगह सीधी बात कहें।',
        bn: 'দুজনের ধরন এক—ইঙ্গিতের বদলে সরাসরি মনের কথা বলুন।',
        mr: 'दोघांची पद्धत एकच—इशाऱ्यांऐवजी सरळ गरज सांगा.',
        ta: 'இருவரின் முறையும் ஒன்று—குறிப்புகளுக்குப் பதில் நேரடியாகப் பேசுங்கள்.',
        gu: 'બંનેની રીત એક છે—ઈશારાને બદલે સીધી વાત કહો.',
      }),
    };
  }
  if (kind === 'complementary') {
    return {
      greenFlags: L({
        en: ['You’re instantly clocking each other’s vibe from day one', `${a.name} inspires action while ${b.name} keeps perspective fresh`],
        hi: ['पहली बातचीत से ही मज़ेदार केमिस्ट्री', 'एक दूसरे का उत्साह और सोच बढ़ाना'],
        bn: ['প্রথম থেকেই চমৎকার কেমিস্ট্রি ও আড্ডা', 'একে অপরের উৎসাহ ও ভাবনা বাড়ানো'],
        mr: ['पहिल्या दिवसापासूनच छान केमिस्ट्री', 'एकमेकांना नवी ऊर्जा आणि दृष्टिकोन देणे'],
        ta: ['முதல் நாளிலிருந்தே சுவாரஸ்யமான ஈர்ப்பு', 'ஒருவரின் ஆர்வத்தை மற்றவர் பெருக்குதல்'],
        gu: ['પહેલા દિવસથી જ સરસ કેમિસ્ટ્રી', 'એકબીજાનો ઉત્સાહ અને વિચારો વધારવા'],
      }),
      redFlags: L({
        en: ['Chemistry can hide mismatched long-term habits', 'Someone can feel unheard when things move fast'],
        hi: ['तेज़ आकर्षण के बीच असल आदतों को नज़रअंदाज़ करना', 'जल्दबाज़ी में एक-दूसरे को ठीक से न सुन पाना'],
        bn: ['আকর্ষণের মাঝে দীর্ঘমেয়াদি অভ্যাস এড়িয়ে যাওয়া', 'তাড়াহুড়োয় কারও কথা না শোনা'],
        mr: ['आकर्षणाच्या ओघात खऱ्या सवयींकडे दुर्लक्ष होणे', 'घाईगडबडीत एकमेकांचे न ऐकणे'],
        ta: ['ஈர்ப்பில் நீண்டகாலப் பழக்கங்களைக் கவனிக்காமல் விடுதல்', 'அவசரத்தில் ஒருவர் பேசுவதைக் கேட்கத் தவறுதல்'],
        gu: ['આકર્ષણમાં લાંબા ગાળાની આદતોને અવગણવી', 'ઉતાવળમાં એકબીજાને ન સાંભળવું'],
      }),
      bestDateIdea: L({
        en: 'Try something neither of you has done before—food market, workshop, or rooftop',
        hi: 'कुछ नया ट्राय करें—फ़ूड मार्केट, वर्कशॉप या रूफ़टॉप डिनर',
        bn: 'নতুন কিছু চেষ্টা করুন—ফুড মার্কেট, ওয়ার্কশপ বা রুফটপ',
        mr: 'काही नवीन ट्राय करा—फूड मार्केट, वर्कशॉप किंवा रूफटॉप',
        ta: 'புதிய அனுபவம்—உணவுச் சந்தை, பட்டறை அல்லது ரூஃப்டாப்',
        gu: 'કંઈક નવું અજમાવો—ફૂડ માર્કેટ, વર્કશોપ અથવા રૂફટોપ',
      }),
      conflictStyle: L({
        en: 'One reacts quick, the other cools down quick—agree to pause before sending long texts.',
        hi: 'एक जल्दी रिएक्ट करता है, दूसरा शांत रहता है—लंबी बहस वाले मैसेज से पहले रुकें।',
        bn: 'একজন দ্রুত প্রতিক্রিয়া দেখায়, অন্যজন শান্ত হয়—বড় মেসেজের আগে একটু থামুন।',
        mr: 'एक लवकर प्रतिक्रिया देतो, दुसरा शांत राहतो—मोठ्या मेसेजपूर्वी थोडे थांबा.',
        ta: 'ஒருவர் வேகமாகப் பதில் சொல்ல, மற்றவர் அமைதியாவார்—நீண்ட மெசேஜ் அனுப்பும் முன் சற்று நிறுத்துங்கள்.',
        gu: 'એક ઝડપથી પ્રતિક્રિયા આપે, બીજો શાંત થાય—લાંબા મેસેજ પહેલા થોડો વિરામ લો.',
      }),
    };
  }
  if (kind === 'modality') {
    return {
      greenFlags: L({
        en: ['Power-couple aura—you push each other to level up', 'Huge mutual respect once trust is earned'],
        hi: ['एक-दूसरे को आगे बढ़ने के लिए प्रेरित करना', 'भरोसा बनने पर गहरा सम्मान'],
        bn: ['একে অপরকে উন্নতি করতে অনুপ্রাণিত করা', 'বিশ্বাস জন্মালে গভীর সম্মান'],
        mr: ['एकमेकांना प्रगतीसाठी प्रेरित करणे', 'विश्वास बसल्यावर गाढ आदर'],
        ta: ['ஒருவரை ஒருவர் உயர்த்திப் பிடிக்கும் சக்தி', 'நம்பிக்கை வந்ததும் ஆழமான மரியாதை'],
        gu: ['એકબીજાને આગળ વધવા પ્રેરિત કરવા', 'વિશ્વાસ બને ત્યારે ઊંડું સન્માન'],
      }),
      redFlags: L({
        en: ['Ego clashes over who gets the final say', 'Keeping score instead of forgiving small stuff'],
        hi: ['आखिरी फैसले को लेकर ईगो टकराना', 'छोटी बातों को याद रखकर हिसाब लगाना'],
        bn: ['সিদ্ধান্ত নিয়ে অহংকারের সংঘাত', 'ছোট ভুল ভুলে না গিয়ে মনে রাখা'],
        mr: ['अंतिम निर्णयावरून अहंकार टकराणे', 'लहान चुका लक्षात ठेवणे'],
        ta: ['இறுதி முடிவில் ஈகோ மோதல்', 'சிறிய தவறுகளை மன்னிக்காமல் நினைவில் வைத்தல்'],
        gu: ['છેલ્લા નિર્ણય પર અહંકારની ટક્કર', 'નાની વાતો ભૂલવાને બદલે યાદ રાખવી'],
      }),
      bestDateIdea: L({
        en: 'A shared mini-challenge—cook-off, escape room, or sunset hike',
        hi: 'साथ मिलकर कोई छोटा चैलेंज—कुकिंग, एस्केप रूम या आउटडोर वॉक',
        bn: 'একসাথে মজার চ্যালেঞ্জ—রান্না, এস্কেপ রুম বা আউটডোর হাঁটা',
        mr: 'एकत्र एखादे छोटे चॅलेंज—कुकिंग, एस्केप रूम किंवा सनसेट वॉक',
        ta: 'சேர்ந்து ஒரு சவால்—சமையல், எஸ்கேப் ரூம் அல்லது நடைபயணம்',
        gu: 'સાથે નાનો ચેલેન્જ—કૂકિંગ, એસ્કેપ રૂમ અથવા સનસેટ વોક',
      }),
      conflictStyle: L({
        en: 'High passion, stubborn stances—focus on solving the issue, not winning the argument.',
        hi: 'बहस जीतने की नहीं, बात सुलझाने की कोशिश करें।',
        bn: 'তর্কে জেতার বদলে সমস্যা মেটানোয় মন দিন।',
        mr: 'वाद जिंकण्याऐवजी प्रश्न सोडवण्यावर भर द्या.',
        ta: 'வாதத்தில் வெல்வதைவிட பிரச்சினையைத் தீர்ப்பதில் கவனம் செலுத்துங்கள்.',
        gu: 'દલીલ જીતવા કરતાં ઉકેલ લાવવા પર ધ્યાન આપો.',
      }),
    };
  }
  return {
    greenFlags: L({
      en: ['You teach each other totally fresh perspectives', 'Rarely gets boring—lots of curiosity about each other'],
      hi: ['एक-दूसरे से कुछ नया सीखने का मौका', 'रिश्ते में हमेशा नई दिलचस्पी बनी रहती है'],
      bn: ['একে অপরের থেকে নতুন দৃষ্টিভঙ্গি শেখা', 'সম্পর্কে কখনো একঘেয়েমি আসে না'],
      mr: ['एकमेकांकडून नवा दृष्टिकोन शिकणे', 'नाते कधीच कंटाळवाणे होत नाही'],
      ta: ['புதிய கோணங்களை ஒருவரிடமிருந்து ஒருவர் கற்றுக்கொள்ளுதல்', 'உறவு எப்போதும் சுவாரஸ்யமாக இருக்கும்'],
      gu: ['એકબીજા પાસેથી નવો દૃષ્ટિકોણ શીખવો', 'સંબંધ ક્યારેય કંટાળાજનક નથી લાગતો'],
    }),
    redFlags: L({
      en: ['Different comfort zones around plans, money & routines', 'Silent assumptions when affection styles differ'],
      hi: ['प्लान, खर्च या दिनचर्या में अलग पसंद', 'प्यार जताने का तरीका अलग होने से गलतफहमी'],
      bn: ['পরিকল্পনা, খরচ বা রুটিনে ভিন্ন পছন্দ', 'ভালোবাসা প্রকাশের ধরন আলাদা হওয়ায় ভুল বোঝাবুঝি'],
      mr: ['नियोजन, खर्च किंवा सवयींमध्ये वेगळी आवड', 'प्रेम व्यक्त करण्याची पद्धत वेगळी असल्याने गैरसमज'],
      ta: ['திட்டங்கள், செலவு மற்றும் பழக்கங்களில் வேறுபாடு', 'அன்பு காட்டும் முறை வேறுபடுவதால் குழப்பம்'],
      gu: ['પ્લાન, ખર્ચ અથવા દિનચર્યામાં અલગ પસંદગી', 'પ્રેમ વ્યક્ત કરવાની રીત અલગ હોવાથી ગેરસમજ'],
    }),
    bestDateIdea: L({
      en: 'A low-pressure mix of both worlds—chill cafe followed by something spontaneous',
      hi: 'दोनों की पसंद का मिक्स—आरामदायक कैफ़े और फिर अचानक कोई मज़ेदार प्लान',
      bn: 'দুজনের পছন্দের মিশেল—ক্যাফে আড্ডার পর হঠাৎ কোনো প্ল্যান',
      mr: 'दोघांच्या आवडीचा मेळ—छान कॅफे आणि नंतर अचानक काही प्लॅन',
      ta: 'இருவரின் விருப்பமும் கலந்த தேதி—காபி, பின் திடீர் பயணம்',
      gu: 'બંનેની પસંદનો મેળ—કેફે અને પછી અચાનક કોઈ મજેદાર પ્લાન',
    }),
    conflictStyle: L({
      en: 'Take turns explaining what “feeling cared for” looks like before reacting.',
      hi: 'प्रतिक्रिया से पहले बताएं कि आपके लिए अपनापन किस चीज़ से महसूस होता है।',
      bn: 'প্রতিক্রিয়ার আগে খুলে বলুন কোন আচরণে আপনি যত্ন অনুভব করেন।',
      mr: 'प्रतिक्रियेपूर्वी तुम्हाला कोणत्या गोष्टीतून काळजी जाणवते ते सांगा.',
      ta: 'எதிர்வினைக்கு முன் அன்பு உங்களுக்கு எப்படி உணரப்படுகிறது என்பதைப் பகிருங்கள்.',
      gu: 'પ્રતિક્રિયા પહેલા કહો કે તમને શેનાથી કાળજી અનુભવાય છે.',
    }),
  };
}

function buildMulankFlags(
  score: number,
  lang: CompatLang
): Pick<CompatibilityResult, 'greenFlags' | 'redFlags' | 'bestDateIdea' | 'conflictStyle'> {
  const L = <T,>(vals: Record<CompatLang, T>): T => vals[lang];
  if (score >= 74) {
    return {
      greenFlags: L({
        en: ['Natural loyalty & shared core values', 'Easy emotional trust even early on'],
        hi: ['स्वाभाविक भरोसा और एक जैसी सोच', 'शुरुआत से ही गहरा अपनापन'],
        bn: ['স্বাভাবিক বিশ্বাস ও একই মূল্যবোধ', 'শুরু থেকেই সহজ আবেগী নির্ভরতা'],
        mr: ['नैसर्गिक विश्वास आणि समान मूल्ये', 'सुरुवातीपासूनच सहज आपुलकी'],
        ta: ['இயற்கையான நம்பிக்கையும் ஒரே மதிப்பீடுகளும்', 'தொடக்கத்திலிருந்தே ஆழமான புரிதல்'],
        gu: ['કુદરતી વિશ્વાસ અને સમાન મૂલ્યો', 'શરૂઆતથી જ સહજ લાગણી'],
      }),
      redFlags: L({
        en: ['Getting too comfortable and stopping small effort', 'Avoiding tough talks to keep the peace'],
        hi: ['ज़्यादा सहज होकर छोटे प्रयास कम करना', 'शांति के लिए ज़रूरी बातों को टालना'],
        bn: ['বেশি স্বচ্ছন্দ হয়ে ছোট যত্ন কমিয়ে দেওয়া', 'শান্তির জন্য কঠিন কথা এড়িয়ে যাওয়া'],
        mr: ['जास्त सवय झाल्यावर लहान प्रयत्न कमी होणे', 'शांततेसाठी कठीण संवाद टाळणे'],
        ta: ['அதிக சௌகரியத்தால் சிறிய முயற்சிகள் குறைதல்', 'அமைதிக்காக முக்கிய பேச்சுகளைத் தவிர்த்தல்'],
        gu: ['વધુ સહજ થઈને નાના પ્રયત્નો ઘટાડવા', 'શાંતિ માટે મહત્ત્વની વાતો ટાળવી'],
      }),
      bestDateIdea: L({
        en: 'Unplugged evening—great food and zero distractions',
        hi: 'फ़ोन से दूर एक सुकून भरी शाम और अच्छा खाना',
        bn: 'ফোন দূরে রেখে সুন্দর খাবার ও মনখোলা আড্ডা',
        mr: 'फोन बाजूला ठेवून शांत संध्याकाळ आणि छान जेवण',
        ta: 'தொலைபேசியைத் தவிர்த்து அமைதியான மாலை உணவு',
        gu: 'ફોન દૂર રાખી શાંત સાંજ અને સારું ભોજન',
      }),
      conflictStyle: L({
        en: 'Talk it through calmly the same day—resentment melts fast here.',
        hi: 'उसी दिन शांत रहकर बात सुलझा लें—मनमुटाव जल्दी खत्म होगा।',
        bn: 'সেদিনই শান্তভাবে কথা বলুন—অভিমান দ্রুত কেটে যাবে।',
        mr: 'त्याच दिवशी शांतपणे बोला—गैरसमज लगेच मिटतील.',
        ta: 'அன்றே அமைதியாகப் பேசி விடுங்கள்—மனஸ்தாபம் உடனே நீங்கும்.',
        gu: 'એ જ દિવસે શાંતિથી વાત કરી લો—મનદુઃખ જલ્દી દૂર થશે.',
      }),
    };
  }
  return {
    greenFlags: L({
      en: ['Balancing strengths help you cover each other’s gaps', 'Strong potential for long-term personal growth'],
      hi: ['एक-दूसरे की कमियों को पूरा करने वाला साथ', 'समय के साथ दोनों का निखार'],
      bn: ['একে অপরের ঘাটতি পূরণ করার ক্ষমতা', 'সময়ের সাথে ব্যক্তিগত উন্নতির দারুণ সুযোগ'],
      mr: ['एकमेकांच्या कमतरता भरून काढणारी साथ', 'काळानुसार दोघांची प्रगती'],
      ta: ['ஒருவரின் குறைகளை மற்றவர் நிரப்பும் பலம்', 'காலப்போக்கில் நல்ல தனிப்பட்ட வளர்ச்சி'],
      gu: ['એકબીજાની ખામી પૂરવાનો સાથ', 'સમય સાથે બંનેનો વિકાસ'],
    }),
    redFlags: L({
      en: ['Clashing pace around commitment or control', 'Unspoken expectations turning into quiet distance'],
      hi: ['फैसलों और नियंत्रण को लेकर टकराव', 'अनकही अपेक्षाओं से दूरी बढ़ना'],
      bn: ['সিদ্ধান্ত ও নিয়ন্ত্রণ নিয়ে মতভেদ', 'অব্যক্ত প্রত্যাশা থেকে দূরত্ব বাড়া'],
      mr: ['निर्णय आणि नियंत्रणावरून मतभेद', 'न बोललेल्या अपेक्षांमुळे अंतर वाढणे'],
      ta: ['முடிவுகளும் கட்டுப்பாடும் குறித்து முரண்பாடு', 'சொல்லாத எதிர்பார்ப்புகளால் இடைவெளி'],
      gu: ['નિર્ણય અને નિયંત્રણ પર મતભેદ', 'અવ્યક્ત અપેક્ષાઓથી અંતર વધવું'],
    }),
    bestDateIdea: L({
      en: 'Daytime walk, exhibition, or calm coffee meetup to keep energy balanced',
      hi: 'दिन की वॉक, कोई प्रदर्शनी या शांत कॉफ़ी डेट',
      bn: 'দিনের বেলায় হাঁটা, প্রদর্শনী বা শান্ত কফি ডেট',
      mr: 'दुपारची वॉक, प्रदर्शन किंवा शांत कॉफी डेट',
      ta: 'பகல் நடைபயணம், கண்காட்சி அல்லது அமைதியான காபி டேட்',
      gu: 'દિવસની વોક, પ્રદર્શન અથવા શાંત કોફી ડેટ',
    }),
    conflictStyle: L({
      en: 'Clear boundaries first, solutions second—never argue when tired.',
      hi: 'पहले स्पष्ट सीमाएं तय करें—थकान में बहस से बचें।',
      bn: 'আগে স্পষ্ট সীমা ঠিক করুন—ক্লান্ত অবস্থায় তর্ক এড়িয়ে চলুন।',
      mr: 'आधी स्पष्ट मर्यादा ठरवा—थकल्यावर वाद टाळा.',
      ta: 'முதலில் தெளிவான எல்லைகள்—சோர்வாக இருக்கும்போது விவாதிக்க வேண்டாம்.',
      gu: 'પહેલા સ્પષ્ટ મર્યાદા નક્કી કરો—થાકમાં દલીલ ટાળો.',
    }),
  };
}

const COMPLEMENTARY_ELEMENTS: Record<ZodiacElement, ZodiacElement> = {
  Fire: 'Air',
  Air: 'Fire',
  Earth: 'Water',
  Water: 'Earth',
};

const GENDER_LABELS: Record<SignGender, string> = {
  male: 'Male',
  female: 'Female',
  nonbinary: 'Non-Binary',
};

function isActivePolarity(element: ZodiacElement): boolean {
  return element === 'Fire' || element === 'Air';
}

function buildGenderInsight(
  a: ZodiacSignInfo,
  b: ZodiacSignInfo,
  genderA: SignGender,
  genderB: SignGender
): { scoreDelta: number; dynamic: string } {
  const aLabel = `${a.name} (${GENDER_LABELS[genderA]})`;
  const bLabel = `${b.name} (${GENDER_LABELS[genderB]})`;
  const aActive = isActivePolarity(a.element);
  const bActive = isActivePolarity(b.element);

  const aStyle =
    genderA === 'male'
      ? `active ${a.rulingPlanet}-driven Mars expression`
      : genderA === 'female'
        ? `receptive ${a.rulingPlanet}-ruled Venus intuition`
        : `fluid ${a.rulingPlanet}-guided balance`;

  const bStyle =
    genderB === 'male'
      ? `direct ${b.rulingPlanet}-driven momentum`
      : genderB === 'female'
        ? `magnetic ${b.rulingPlanet}-ruled emotional depth`
        : `versatile ${b.rulingPlanet}-guided perspective`;

  if (aActive !== bActive) {
    return {
      scoreDelta: 2,
      dynamic: `${aLabel} brings ${aStyle}, while ${bLabel} grounds the bond with ${bStyle} — creating classic Yin–Yang polarity where ${a.element} curiosity meets ${b.element} stability.`,
    };
  }

  if (genderA === genderB) {
    return {
      scoreDelta: 0,
      dynamic: `${aLabel} × ${bLabel} share parallel emotional pacing: ${a.rulingPlanet} and ${b.rulingPlanet} mirror each other closely, though taking turns leading keeps friction low.`,
    };
  }

  return {
    scoreDelta: 1,
    dynamic: `${aLabel} (${aStyle}) and ${bLabel} (${bStyle}) spark natural chemistry through ${a.element}–${b.element} interplay and complementary communication.`,
  };
}

export function getSignCompatibility(
  signAId: ZodiacSignId,
  signBId: ZodiacSignId,
  genderA?: SignGender,
  genderB?: SignGender,
  language: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu' = 'en'
): CompatibilityResult {
  const a = getZodiacSignById(signAId);
  const b = getZodiacSignById(signBId);
  const wheelDist = getSignWheelDistance(a.id, b.id);
  const pairTwist = (stablePairHash(a.id, b.id) % 15) - 6;

  let base: Omit<CompatibilityResult, 'bondScores'>;
  let kind: 'mirror' | 'same' | 'complementary' | 'modality' | 'contrast' = 'contrast';

  if (a.id === b.id) {
    kind = 'mirror';
    const flags = buildSignFlags(a, b, kind, language);
    base = {
      ...flags,
      score: clampScore(72 + pairTwist),
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: समान ऊर्जा`
          : language === 'bn'
            ? `${a.name} × ${b.name}: সমান শক্তি`
            : language === 'mr'
              ? `${a.name} × ${b.name}: समान ऊर्जा`
              : language === 'ta'
                ? `${a.name} × ${b.name}: ஒரே ஆற்றல்`
                : language === 'gu'
                  ? `${a.name} × ${b.name}: સમાન ઊર્જા`
                  : `${a.name} × ${b.name}: Mirror Energy`,
      strengths:
        language === 'hi'
          ? `आप दोनों में ${a.element} तत्व और ${a.rulingPlanet} के गुण समान हैं, जिससे आपसी समझ सहज होती है।`
          : language === 'bn'
            ? `আপনাদের দুজনেরই ${a.element} তত্ত্ব ও ${a.rulingPlanet} প্রভাব এক, ফলে বোঝাপড়া সহজ হয়।`
            : language === 'mr'
              ? `तुम्हा दोघांमध्ये ${a.element} तत्त्व आणि ${a.rulingPlanet} गुण समान आहेत, त्यामुळे समजूतदारपणा सहज येतो.`
              : language === 'ta'
                ? `இருவருக்கும் ${a.element} தத்துவமும் ${a.rulingPlanet} ஆதிக்கமும் ஒரே மாதிரி உள்ளதால் புரிதல் எளிது.`
                : language === 'gu'
                  ? `તમારા બંનેમાં ${a.element} તત્વ અને ${a.rulingPlanet} ગુણ સમાન હોવાથી સમજણ સહજ છે.`
                  : `You share the same ${a.element} instincts and ${a.rulingPlanet}-ruled drive, making unspoken understanding effortless.`,
      watchOut:
        language === 'hi'
          ? `एक जैसी प्रवृत्ति होने से कभी-कभी ज़िद या मतभेद बढ़ सकते हैं।`
          : language === 'bn'
            ? `একই স্বভাব হওয়ায় কখনো কখনো জেদ বা মতপার্থক্য বাড়তে পারে।`
            : language === 'mr'
              ? `सारख्या स्वभावामुळे कधीकधी हट्ट किंवा मतभेद वाढू शकतात.`
              : language === 'ta'
                ? `ஒரே மாதிரி குணம் இருப்பதால் சில சமயம் பிடிவாதம் அதிகரிக்கலாம்.`
                : language === 'gu'
                  ? `એકસરખા સ્વભાવને કારણે ક્યારેક જીદ વધી શકે છે.`
                  : `Double ${a.quality.toLowerCase()} energy can amplify stubbornness when you both want your way.`,
    };
  } else if (a.element === b.element) {
    kind = 'same';
    const flags = buildSignFlags(a, b, kind, language);
    base = {
      ...flags,
      score: clampScore(85 + pairTwist),
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: स्वाभाविक तालमेल`
          : language === 'bn'
            ? `${a.name} × ${b.name}: স্বাভাবিক ছন্দ`
            : language === 'mr'
              ? `${a.name} × ${b.name}: नैसर्गिक ताळमेळ`
              : language === 'ta'
                ? `${a.name} × ${b.name}: இயற்கை ஒத்திசைவு`
                : language === 'gu'
                  ? `${a.name} × ${b.name}: કુદરતી તાલમેલ`
                  : `${a.name} × ${b.name}: Natural Flow`,
      strengths:
        language === 'hi'
          ? `दोनों ${a.element} राशियाँ होने से भावनात्मक लय और तालमेल स्वाभाविक रूप से मजबूत रहता है।`
          : language === 'bn'
            ? `দুটিই ${a.element} রাশি হওয়ায় আবেগ ও বোঝাপড়ার ছন্দ স্বাভাবিকভাবেই দৃঢ় থাকে।`
            : language === 'mr'
              ? `दोन्ही ${a.element} राशी असल्याने भावनिक ताळमेळ नैसर्गिकरीत्या मजबूत राहतो.`
              : language === 'ta'
                ? `இரண்டும் ${a.element} ராசிகள் என்பதால் உணர்ச்சி ரீதியான ஒத்திசைவு இயற்கையாகவே வலுவானது.`
                : language === 'gu'
                  ? `બંને ${a.element} રાશિઓ હોવાથી ભાવનાત્મક તાલમેલ સહજ રીતે મજબૂત રહે છે.`
                  : `Both ${a.element} signs speak the same emotional language, creating natural momentum and shared rhythm.`,
      watchOut:
        language === 'hi'
          ? `अलग स्वभाव (${a.quality} बनाम ${b.quality}) के कारण निर्णय लेने की गति अलग हो सकती है।`
          : language === 'bn'
            ? `ভিন্ন গতির (${a.quality} বনাম ${b.quality}) কারণে সিদ্ধান্ত নেওয়ার ধরন আলাদা হতে পারে।`
            : language === 'mr'
              ? `वेगळ्या स्वभावामुळे (${a.quality} वि. ${b.quality}) निर्णयाची गती भिन्न असू शकते.`
              : language === 'ta'
                ? `வேறுபட்ட தன்மை (${a.quality} vs ${b.quality}) காரணமாக முடிவு எடுக்கும் வேகம் மாறுபடலாம்.`
                : language === 'gu'
                  ? `અલગ સ્વભાવ (${a.quality} વિ. ${b.quality}) થી નિર્ણયની ગતિ જુદી હોઈ શકે છે.`
                  : `Different modalities (${a.quality} vs ${b.quality}) mean you may pace decisions differently.`,
    };
  } else if (COMPLEMENTARY_ELEMENTS[a.element] === b.element) {
    kind = 'complementary';
    const flags = buildSignFlags(a, b, kind, language);
    // Sextile (60°, 3/11) flows smoothly; Opposition (180°, 7/7) has strong spark plus real friction.
    const aspectBase = wheelDist === 6 ? 58 : 76;
    base = {
      ...flags,
      score: clampScore(aspectBase + pairTwist),
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: आकर्षक संतुलन`
          : language === 'bn'
            ? `${a.name} × ${b.name}: আকর্ষণীয় ভারসাম্য`
            : language === 'mr'
              ? `${a.name} × ${b.name}: आकर्षक संतुलन`
              : language === 'ta'
                ? `${a.name} × ${b.name}: ஈர்ப்பு சமநிலை`
                : language === 'gu'
                  ? `${a.name} × ${b.name}: આકર્ષક સંતુલન`
                  : `${a.name} × ${b.name}: Magnetic Balance`,
      strengths:
        language === 'hi'
          ? `${a.element} और ${b.element} एक-दूसरे को ऊर्जा देते हैं—${a.name} में ${a.rulingPlanet} की चमक और ${b.name} में ${b.rulingPlanet} की समझ है।`
          : language === 'bn'
            ? `${a.element} ও ${b.element} একে অপরকে শক্তি দেয়—${a.name} আনে উৎসাহ ও ${b.name} আনে দৃষ্টিভঙ্গি।`
            : language === 'mr'
              ? `${a.element} आणि ${b.element} एकमेकांना ऊर्जा देतात—${a.name} उत्साह आणतो आणि ${b.name} समजूत.`
              : language === 'ta'
                ? `${a.element} மற்றும் ${b.element} ஒன்றையொன்று வலுப்படுத்துகின்றன—${a.name} ஆற்றலையும் ${b.name} பார்வையையும் தருகின்றன.`
                : language === 'gu'
                  ? `${a.element} અને ${b.element} એકબીજાને ઊર્જા આપે છે—${a.name} ઉત્સાહ અને ${b.name} સમજ લાવે છે.`
                  : `${a.element} and ${b.element} energize each other—${a.name} brings ${a.rulingPlanet} spark while ${b.name} adds ${b.rulingPlanet} perspective.`,
      watchOut:
        language === 'hi'
          ? 'तनाव के समय स्पष्ट संवाद बनाए रखें ताकि मतभेद उलझन न बनें।'
          : language === 'bn'
            ? 'চাপের সময় স্পষ্ট কথা বলুন যাতে পার্থক্যগুলো ভুল বোঝাবুঝি না তৈরি করে।'
            : language === 'mr'
              ? 'तणावाच्या वेळी स्पष्ट संवाद ठेवा म्हणजे गैरसमज होणार नाहीत.'
              : language === 'ta'
                ? 'மன அழுத்தத்தின்போது தெளிவாகப் பேசுங்கள்; அது கருத்து வேறுபாடுகளைத் தவிர்க்கும்.'
                : language === 'gu'
                  ? 'તણાવ સમયે સ્પષ્ટ સંવાદ રાખો જેથી ગેરસમજ ન થાય.'
                  : 'Keep communication explicit when stress hits so differences stay exciting rather than confusing.',
    };
  } else if (a.quality === b.quality) {
    kind = 'modality';
    const flags = buildSignFlags(a, b, kind, language);
    base = {
      ...flags,
      score: clampScore(44 + pairTwist),
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: प्रगतिशील चुनौती`
          : language === 'bn'
            ? `${a.name} × ${b.name}: অগ্রগতির চ্যালেঞ্জ`
            : language === 'mr'
              ? `${a.name} × ${b.name}: प्रगतीशील आव्हान`
              : language === 'ta'
                ? `${a.name} × ${b.name}: வளர்ச்சி சவால்`
                : language === 'gu'
                  ? `${a.name} × ${b.name}: પ્રગતિશીલ પડકાર`
                  : `${a.name} × ${b.name}: High-Growth Tension`,
      strengths:
        language === 'hi'
          ? `दोनों ${a.quality} राशियाँ एक-दूसरे को आगे बढ़ने और नई ऊंचाइयों तक पहुंचने के लिए प्रेरित करती हैं।`
          : language === 'bn'
            ? `দুটিই ${a.quality} রাশি হওয়ায় একে অপরকে দ্রুত এগোতে ও উন্নতি করতে অনুপ্রাণিত করে।`
            : language === 'mr'
              ? `दोन्ही ${a.quality} राशी एकमेकांना पुढे जाण्यासाठी आणि वाढण्यासाठी प्रेरित करतात.`
              : language === 'ta'
                ? `இரண்டு ${a.quality} ராசிகளும் ஒன்றையொன்று வளர்ச்சியை நோக்கித் தூண்டுகின்றன.`
                : language === 'gu'
                  ? `બંને ${a.quality} રાશિઓ એકબીજાને આગળ વધવા પ્રેરણા આપે છે.`
                  : `Both ${a.quality} signs push each other to evolve fast and challenge comfort zones.`,
      watchOut:
        language === 'hi'
          ? `${a.element} और ${b.element} दबाव में अलग प्रतिक्रिया देते हैं—बहस से पहले थोड़ा समय लें।`
          : language === 'bn'
            ? `${a.element} ও ${b.element} চাপে ভিন্নভাবে প্রতিক্রিয়া দেখায়—তর্কের আগে একটু সময় নিন।`
            : language === 'mr'
              ? `${a.element} आणि ${b.element} दबावाखाली वेगळे वागतात—चर्चेपूर्वी थोडा वेळ घ्या.`
              : language === 'ta'
                ? `${a.element} மற்றும் ${b.element} அழுத்தத்தில் வேறுபடலாம்—வாக்குவாதத்திற்கு முன் சற்று அமைதி கொள்ளவும்.`
                : language === 'gu'
                  ? `${a.element} અને ${b.element} દબાણમાં અલગ પ્રતિક્રિયા આપે છે—ચર્ચા પહેલાં થોડો સમય લો.`
                  : `${a.element} and ${b.element} react differently under pressure—give each other space before debating.`,
    };
  } else {
    kind = 'contrast';
    const flags = buildSignFlags(a, b, kind, language);
    // Quincunx (150°, Vedic 6/8 Shadashtaka) is classically tougher than adjacent Semi-sextile (30°, 2/12).
    const aspectBase = wheelDist === 5 ? 29 : 36;
    base = {
      ...flags,
      score: clampScore(aspectBase + pairTwist),
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: जिज्ञासा और विविधता`
          : language === 'bn'
            ? `${a.name} × ${b.name}: কৌতূহল ও বৈচিত্র্য`
            : language === 'mr'
              ? `${a.name} × ${b.name}: कुतूहल आणि विविधता`
              : language === 'ta'
                ? `${a.name} × ${b.name}: ஆர்வம் & வேறுபாடு`
                : language === 'gu'
                  ? `${a.name} × ${b.name}: જિજ્ઞાસા અને વિવિધતા`
                  : `${a.name} × ${b.name}: Curiosity & Contrast`,
      strengths:
        language === 'hi'
          ? `${a.element} और ${b.element} का मेल एक-दूसरे की कमियों को पूरा करता है और नया दृष्टिकोण देता है।`
          : language === 'bn'
            ? `${a.element} ও ${b.element} একে অপরের ঘাটতি পূরণ করে এবং নতুন দৃষ্টিভঙ্গি দেয়।`
            : language === 'mr'
              ? `${a.element} आणि ${b.element} एकमेकांच्या कमतरता भरून काढतात आणि नवा दृष्टिकोन देतात.`
              : language === 'ta'
                ? `${a.element} மற்றும் ${b.element} இணைவு ஒருவரின் குறைகளை மற்றவர் நிறைவு செய்ய உதவுகிறது.`
                : language === 'gu'
                  ? `${a.element} અને ${b.element} એકબીજાની ખામી પૂરી કરે છે અને નવો દૃષ્ટિકોણ આપે છે.`
                  : `${a.element} meets ${b.element}: you bring contrasting strengths that cover each other’s blind spots.`,
      watchOut:
        language === 'hi'
          ? 'दिनचर्या और अपेक्षाओं को लेकर शुरुआत से ही स्पष्ट तालमेल रखें।'
          : language === 'bn'
            ? 'রুটিন ও প্রত্যাশা নিয়ে শুরু থেকেই স্পষ্ট বোঝাপড়া রাখুন।'
            : language === 'mr'
              ? 'दैनंदिन सवयी व अपेक्षांबद्दल सुरुवातीपासून स्पष्टता ठेवा.'
              : language === 'ta'
                ? 'தினசரி பழக்கவழக்கம் மற்றும் எதிர்பார்ப்புகளில் ஆரம்பத்திலிருந்தே தெளிவாக இருங்கள்.'
                : language === 'gu'
                  ? 'દિનચર્યા અને અપેક્ષાઓ વિશે શરૂઆતથી જ સ્પષ્ટતા રાખો.'
                  : 'Expectations around routine and spontaneity need clear alignment early on.',
    };
  }

  if (genderA && genderB) {
    const genderInfo = buildGenderInsight(a, b, genderA, genderB);
    const finalScore = clampScore(base.score + genderInfo.scoreDelta);
    return {
      ...base,
      score: finalScore,
      bondScores: buildSignBondScores(a, b, finalScore, kind, language),
      headline: `${a.name} (${GENDER_LABELS[genderA]}) × ${b.name} (${GENDER_LABELS[genderB]})`,
      genderDynamic: genderInfo.dynamic,
    };
  }

  return {
    ...base,
    bondScores: buildSignBondScores(a, b, base.score, kind, language),
  };
}

const MULANK_GRAHA: Record<number, { planet: string; activePolarity: boolean }> = {
  1: { planet: 'Sun (Surya)', activePolarity: true },
  2: { planet: 'Moon (Chandra)', activePolarity: false },
  3: { planet: 'Jupiter (Guru)', activePolarity: true },
  4: { planet: 'Rahu', activePolarity: true },
  5: { planet: 'Mercury (Budha)', activePolarity: true },
  6: { planet: 'Venus (Shukra)', activePolarity: false },
  7: { planet: 'Ketu', activePolarity: false },
  8: { planet: 'Saturn (Shani)', activePolarity: false },
  9: { planet: 'Mars (Mangal)', activePolarity: true },
};

const MULANK_FRIENDS: Record<number, number[]> = {
  1: [1, 2, 3, 5, 9],
  2: [1, 2, 3, 5],
  3: [1, 2, 3, 9],
  4: [4, 5, 6, 7, 8],
  5: [1, 4, 5, 6],
  6: [4, 5, 6, 7, 8],
  7: [1, 3, 4, 6, 7],
  8: [4, 5, 6, 8],
  9: [1, 2, 3, 9],
};

const MULANK_ENEMIES: Record<number, number[]> = {
  1: [4, 7, 8],
  2: [6],
  3: [5, 6],
  4: [1, 2, 9],
  5: [2],
  6: [1, 2],
  7: [9],
  8: [1, 2, 9],
  9: [4, 5, 8],
};

function getMulankRelation(from: number, to: number): 'friend' | 'enemy' | 'neutral' {
  if (MULANK_FRIENDS[from]?.includes(to)) return 'friend';
  if (MULANK_ENEMIES[from]?.includes(to)) return 'enemy';
  return 'neutral';
}

export function getMulankCompatibility(
  mulankA: number,
  mulankB: number,
  genderA?: SignGender,
  genderB?: SignGender,
  system: 'vedic' | 'western' = 'vedic',
  language: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu' = 'en'
): CompatibilityResult {
  const mA = Math.min(9, Math.max(1, Math.trunc(mulankA)));
  const mB = Math.min(9, Math.max(1, Math.trunc(mulankB)));
  const gA = MULANK_GRAHA[mA];
  const gB = MULANK_GRAHA[mB];
  const labelPrefix = system === 'western' ? 'Birth No.' : 'Mulank';
  const stripSanskrit = (p: string) => p.replace(/\s*\([^)]*\)/g, '');
  const pA = system === 'western' ? stripSanskrit(gA.planet) : gA.planet;
  const pB = system === 'western' ? stripSanskrit(gB.planet) : gB.planet;

  const relAB = getMulankRelation(mA, mB);
  const relBA = getMulankRelation(mB, mA);
  const mulankTwist = (stablePairHash(`m${mA}`, `m${mB}`) % 11) - 5;

  let score = 58;
  let headline =
    language === 'hi'
      ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: संतुलित तालमेल`
      : language === 'bn'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: ভারসাম্যপূর্ণ মিল`
        : language === 'mr'
          ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: संतुलित जुळवणी`
          : language === 'ta'
            ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: சமநிலை பொருத்தம்`
            : language === 'gu'
              ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: સંતુલિત તાલમેલ`
              : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Balanced Alignment`;
  let strengths =
    language === 'hi'
      ? `${pA} और ${pB} एक-दूसरे को संतुलित सीख और आपसी सम्मान देते हैं।`
      : language === 'bn'
        ? `${pA} ও ${pB} একে অপরকে ভারসাম্য ও পারস্পরিক সম্মান দেয়।`
        : language === 'mr'
          ? `${pA} आणि ${pB} एकमेकांना संतुलित शिकवण व आदर देतात.`
          : language === 'ta'
            ? `${pA} மற்றும் ${pB} பரஸ்பர மரியாதையையும் சமநிலையையும் தருகின்றன.`
            : language === 'gu'
              ? `${pA} અને ${pB} એકબીજાને સંતુલન અને પરસ્પર સન્માન આપે છે.`
              : `${pA} and ${pB} bring complementary life lessons and steady mutual respect.`;
  let watchOut =
    language === 'hi'
      ? 'अपेक्षाओं पर स्पष्ट संवाद छोटी गलतफहमियों को दूर रखता है।'
      : language === 'bn'
        ? 'প্রত্যাশা নিয়ে স্পষ্ট কথা ছোট ভুল বোঝাবুঝি দূর করে।'
        : language === 'mr'
          ? 'अपेक्षांबाबत स्पष्ट संवाद गैरसमज दूर ठेवतो.'
          : language === 'ta'
            ? 'எதிர்பார்ப்புகளில் தெளிவான உரையாடல் சிறிய குழப்பங்களைத் தவிர்க்கும்.'
            : language === 'gu'
              ? 'અપેક્ષાઓ પર સ્પષ્ટ સંવાદ ગેરસમજ દૂર રાખે છે.'
              : 'Clear communication around expectations keeps small misunderstandings from lingering.';

  if (mA === mB) {
    score = 76;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: समान ऊर्जा`
        : language === 'bn'
          ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: সমান শক্তি`
          : language === 'mr'
            ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: समान ऊर्जा`
            : language === 'ta'
              ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: ஒரே ஆற்றல்`
              : language === 'gu'
                ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: સમાન ઊર્જા`
                : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Mirror Resonance`;
    strengths =
      language === 'hi'
        ? `दोनों पर ${pA} का प्रभाव होने से प्राथमिकताएं और मूल्य काफी मिलते हैं।`
        : language === 'bn'
          ? `দুজনেরই ওপর ${pA}-এর প্রভাব থাকায় অগ্রাধিকার ও মূল্যবোধ মিলে যায়।`
          : language === 'mr'
            ? `दोघांवर ${pA} चा प्रभाव असल्याने मूल्ये व प्राधान्ये जुळतात.`
            : language === 'ta'
              ? `இருவருக்கும் ${pA} ஆதிக்கம் இருப்பதால் முன்னுரிமைகள் ஒத்துப்போகின்றன.`
              : language === 'gu'
                ? `બંને પર ${pA} નો પ્રભાવ હોવાથી મૂલ્યો અને પ્રાથમિકતાઓ મળે છે.`
                : `Both ruled by ${pA}, you share instinctive priorities, pacing, and values.`;
    watchOut =
      language === 'hi'
        ? `एक ही ग्रह ${pA} का दोहरा प्रभाव कभी-कभी ज़िद बढ़ा सकता है।`
        : language === 'bn'
          ? `একই গ্রহ ${pA}-এর দ্বিগুণ প্রভাব কখনো জেদ বাড়াতে পারে।`
          : language === 'mr'
            ? `एकाच ग्रह ${pA} चा दुहेरी प्रभाव कधीकधी हट्ट वाढवू शकतो.`
            : language === 'ta'
              ? `ஒரே கிரகம் ${pA}-இன் இரட்டை ஆற்றல் பிடிவாதத்தை அதிகரிக்கலாம்.`
              : language === 'gu'
                ? `એક જ ગ્રહ ${pA} નો બેવડો પ્રભાવ જીદ વધારી શકે છે.`
                : `Double ${pA} traits can amplify stubbornness when both want to lead.`;
  } else if (relAB === 'friend' && relBA === 'friend') {
    score = 85;
    headline =
      system === 'western'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: ${language === 'hi' ? 'स्वाभाविक सामंजस्य' : language === 'bn' ? 'স্বাভাবিক সামঞ্জস্য' : language === 'mr' ? 'नैसर्गिक सुसंवाद' : language === 'ta' ? 'இயற்கை ஒத்திசைவு' : language === 'gu' ? 'કુદરતી સુમેળ' : 'Natural Harmony'}`
        : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Graha Mitra`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} मित्र भाव में हैं, जिससे विश्वास और सहयोग सहज रहता है।`
        : language === 'bn'
          ? `${pA} ও ${pB} মিত্রভাবে থাকায় বিশ্বাস ও সহযোগিতা সহজ হয়।`
          : language === 'mr'
            ? `${pA} आणि ${pB} मित्रभावात असल्याने विश्वास व सहकार्य सहज राहते.`
            : language === 'ta'
              ? `${pA} மற்றும் ${pB} நட்பு நிலையில் உள்ளதால் நம்பிக்கையும் ஆதரவும் எளிதில் வளரும்.`
              : language === 'gu'
                ? `${pA} અને ${pB} મિત્ર ભાવમાં હોવાથી વિશ્વાસ અને સહકાર સહજ રહે છે.`
                : system === 'western'
                  ? `${pA} and ${pB} energies align naturally, creating effortless trust and support.`
                  : `${pA} and ${pB} are natural Vedic allies (Mitra), creating effortless trust and support.`;
    watchOut =
      language === 'hi'
        ? 'साझा लक्ष्यों में सक्रिय रहें ताकि सहजता आलस्य में न बदले।'
        : language === 'bn'
          ? 'একসাথে লক্ষ্যে সক্রিয় থাকুন যাতে স্বাচ্ছন্দ্য একঘেয়ে না হয়।'
          : language === 'mr'
            ? 'सामायिक ध्येयांवर सक्रिय राहा म्हणजे नाते रटाळ होणार नाही.'
            : language === 'ta'
              ? 'பொதுவான இலக்குகளில் சுறுசுறுப்பாக இருங்கள்.'
              : language === 'gu'
                ? 'સંયુક્ત લક્ષ્યોમાં સક્રિય રહો જેથી સહજતા આળસ ન બને.'
                : 'Stay intentional with shared goals so comfort doesn’t turn into complacency.';
  } else if (
    (relAB === 'friend' && relBA === 'neutral') ||
    (relAB === 'neutral' && relBA === 'friend')
  ) {
    score = 70;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: सहयोगी प्रवाह`
        : language === 'bn'
          ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: সহায়ক প্রবাহ`
          : language === 'mr'
            ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: सहाय्यक प्रवाह`
            : language === 'ta'
              ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: ஆதரவான ஓட்டம்`
              : language === 'gu'
                ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: સહાયક પ્રવાહ`
                : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Supportive Flow`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} का संगम बहुत सहज है—एक पहल करता है और दूसरा संतुलन लाता है।`
        : language === 'bn'
          ? `${pA} ও ${pB}-এর সমন্বয় সুন্দর—একজন এগিয়ে যায়, অন্যজন ভারসাম্য আনে।`
          : language === 'mr'
            ? `${pA} आणि ${pB} छान जुळतात—एक पुढाकार घेतो, दुसरा शांतता देतो.`
            : language === 'ta'
              ? `${pA} மற்றும் ${pB} நன்கு இணைகின்றன—ஒருவர் தொடங்க, மற்றவர் சமநிலை தருவார்.`
              : language === 'gu'
                ? `${pA} અને ${pB} સારી રીતે મળે છે—એક પહેલ કરે, બીજો સંતુલન લાવે.`
                : `${pA} and ${pB} blend smoothly—one sparks initiative while the other brings calm.`;
    watchOut =
      language === 'hi'
        ? 'तनाव के समय निर्णय की अलग गति को समझें।'
        : language === 'bn'
          ? 'চাপের সময় সিদ্ধান্ত নেওয়ার ভিন্ন গতিকে সম্মান করুন।'
          : language === 'mr'
            ? 'तणावाच्या वेळी निर्णयाच्या वेगळ्या गतीचा आदर करा.'
            : language === 'ta'
              ? 'அழுத்தமான நேரத்தில் ஒருவரின் முடிவு வேகத்தை மதிக்கவும்.'
              : language === 'gu'
                ? 'તણાવ સમયે નિર્ણયની અલગ ગતિને સમજો.'
                : 'Give each other space for different decision speeds under stress.';
  } else if (relAB === 'enemy' && relBA === 'enemy') {
    score = 28;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: विपरीत आकर्षण`
        : language === 'bn'
          ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: বিপরীত আকর্ষণ`
          : language === 'mr'
            ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: विरुद्ध आकर्षण`
            : language === 'ta'
              ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: எதிர் ஈர்ப்பு`
              : language === 'gu'
                ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: વિરોધી આકર્ષણ`
                : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Dynamic Contrast`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} एक-दूसरे को अपने दायरे से बाहर निकलकर बढ़ने की प्रेरणा देते हैं।`
        : language === 'bn'
          ? `${pA} ও ${pB} একে অপরকে সীমার বাইরে গিয়ে বাড়তে উৎসাহিত করে।`
          : language === 'mr'
            ? `${pA} आणि ${pB} एकमेकांना प्रगतीसाठी आव्हान देतात.`
            : language === 'ta'
              ? `${pA} மற்றும் ${pB} ஒன்றையொன்று வளரத் தூண்டுகின்றன.`
              : language === 'gu'
                ? `${pA} અને ${pB} એકબીજાને આગળ વધવાની પ્રેરણા આપે છે.`
                : `${pA} and ${pB} challenge each other to grow beyond comfort zones.`;
    watchOut =
      language === 'hi'
        ? 'विपरीत ग्रह ऊर्जा के कारण धैर्य और स्पष्ट सीमाएं बहुत आवश्यक हैं।'
        : language === 'bn'
          ? 'বিপরীত শক্তির কারণে ধৈর্য ও স্পষ্ট সীমা জরুরি।'
          : language === 'mr'
            ? 'विरुद्ध उर्जेमुळे संयम आणि स्पष्ट मर्यादा आवश्यक आहेत.'
            : language === 'ta'
              ? 'எதிரான ஆற்றலால் பொறுமையும் தெளிவான எல்லைகளும் அவசியம்.'
              : language === 'gu'
                ? 'વિરોધી ઊર્જાને લીધે ધૈર્ય અને સ્પષ્ટ મર્યાદા જરૂરી છે.'
                : system === 'western'
                  ? 'Opposing ruling energies mean patience and clear boundaries are essential.'
                  : 'Vedic Shatru (opposing) planetary energy means patience and boundaries are essential.';
  } else if (relAB === 'enemy' || relBA === 'enemy') {
    score = 42;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: अनुभव से विकास`
        : language === 'bn'
          ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: অভিজ্ঞতায় বিকাশ`
          : language === 'mr'
            ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: अनुभवातून विकास`
            : language === 'ta'
              ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: அனுபவ வளர்ச்சி`
              : language === 'gu'
                ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: અનુભવથી વિકાસ`
                : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Growth Through Contrast`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} की अलग लय रिश्ते को रोचक बनाए रखती है।`
        : language === 'bn'
          ? `${pA} ও ${pB}-এর ভিন্ন ছন্দ সম্পর্ককে আকর্ষণীয় রাখে।`
          : language === 'mr'
            ? `${pA} आणि ${pB} ची वेगळी लय नाते रंजक ठेवते.`
            : language === 'ta'
              ? `${pA} மற்றும் ${pB}-இன் வேறுபட்ட ஓட்டம் உறவை சுவாரஸ்யமாக வைக்கும்.`
              : language === 'gu'
                ? `${pA} અને ${pB} ની અલગ લય સંબંધને રસપ્રદ રાખે છે.`
                : `Contrasting rhythms between ${pA} and ${pB} keep the dynamic intriguing.`;
    watchOut =
      language === 'hi'
        ? 'अनकही अपेक्षाओं को समय पर साझा करना तनाव कम करेगा।'
        : language === 'bn'
          ? 'অব্যক্ত প্রত্যাশাগুলো সময়মতো বললে চাপ কমবে।'
          : language === 'mr'
            ? 'न बोललेल्या अपेक्षा वेळेवर सांगितल्यास तणाव कमी होईल.'
            : language === 'ta'
              ? 'சொல்லப்படாத எதிர்பார்ப்புகளை முன்கூட்டியே பகிர்வது மன அழுத்தத்தைக் குறைக்கும்.'
              : language === 'gu'
                ? 'અવ્યક્ત અપેક્ષાઓ સમયસર જણાવવાથી તણાવ ઘટે છે.'
                : 'One-sided friction can surface if unspoken expectations build up.';
  }

  score = clampScore(score + mulankTwist);

  if (genderA && genderB) {
    const aLabel = `${labelPrefix} ${mA} (${GENDER_LABELS[genderA]})`;
    const bLabel = `${labelPrefix} ${mB} (${GENDER_LABELS[genderB]})`;
    const aRole = genderA === 'female' ? 'her' : genderA === 'male' ? 'his' : 'their';
    const bRole = genderB === 'female' ? 'her' : genderB === 'male' ? 'his' : 'their';

    const aExpressesBold = gA.activePolarity;
    const bExpressesBold = gB.activePolarity;
    const polarityBalance = aExpressesBold !== bExpressesBold;

    let genderDelta = 0;
    let roleSummary = '';
    let genderStrength = '';
    let genderWatchOut = '';

    if (genderA !== genderB && genderA !== 'nonbinary' && genderB !== 'nonbinary') {
      const maleFirst = genderA === 'male';
      const maleMulank = maleFirst ? mA : mB;
      const femaleMulank = maleFirst ? mB : mA;
      const malePlanet = maleFirst ? gA.planet : gB.planet;
      const femalePlanet = maleFirst ? gB.planet : gA.planet;
      const maleBold = maleFirst ? aExpressesBold : bExpressesBold;
      const femaleBold = maleFirst ? bExpressesBold : aExpressesBold;

      if (maleBold && !femaleBold) {
        genderDelta = 3;
        roleSummary =
          system === 'western'
            ? `Classic polarity: ${labelPrefix} ${maleMulank} (${stripSanskrit(malePlanet)}) brings steady outward drive while ${labelPrefix} ${femaleMulank} (${stripSanskrit(femalePlanet)}) anchors intuition and warmth.`
            : `In traditional Vedic polarity, Mulank ${maleMulank} (${malePlanet}) brings steady outward drive while Mulank ${femaleMulank} (${femalePlanet}) anchors intuition and warmth.`;
        genderStrength = `${strengths} ${maleFirst ? aLabel : bLabel} naturally initiates plans while ${maleFirst ? bLabel : aLabel} nurtures emotional depth.`;
        genderWatchOut = `${watchOut} Make sure practical decisions include both voices rather than defaulting to habit.`;
      } else if (!maleBold && femaleBold) {
        genderDelta = 2;
        roleSummary = `Dynamic role-reversal: Mulank ${femaleMulank} (${femalePlanet}) brings decisive leadership while Mulank ${maleMulank} (${malePlanet}) offers calm empathy and patience.`;
        genderStrength = `${strengths} ${maleFirst ? bLabel : aLabel} sparks bold momentum while ${maleFirst ? aLabel : bLabel} keeps the bond grounded and thoughtful.`;
        genderWatchOut = `${watchOut} Respect each other’s unconventional rhythm—avoid comparing your dynamic to traditional stereotypes.`;
      } else if (maleBold && femaleBold) {
        genderDelta = 1;
        roleSummary = `Dual high-drive match: both Mulank ${maleMulank} (${malePlanet}) and Mulank ${femaleMulank} (${femalePlanet}) carry assertive, independent energy.`;
        genderStrength = `${strengths} Neither partner holds back—ambition, honesty, and shared adventures stay strong.`;
        genderWatchOut = `${watchOut} Two strong wills can clash over control; rotate who takes the lead on big choices.`;
      } else {
        genderDelta = 2;
        roleSummary = `Dual receptive match: both Mulank ${maleMulank} (${malePlanet}) and Mulank ${femaleMulank} (${femalePlanet}) prioritize emotional safety and quiet loyalty.`;
        genderStrength = `${strengths} Deep mutual sensitivity helps you sense each other’s mood without over-explaining.`;
        genderWatchOut = `${watchOut} Speak desires aloud instead of waiting for the other person to make the first move.`;
      }
    } else if (genderA === 'female' && genderB === 'female') {
      genderDelta = polarityBalance ? 3 : 2;
      roleSummary = polarityBalance
        ? `Sisterly-mirror polarity: ${aLabel} (${gA.planet}) and ${bLabel} (${gB.planet}) balance expressive drive with intuitive emotional care.`
        : `Shared feminine-receptive resonance between ${aLabel} and ${bLabel} deepens empathy and unspoken understanding.`;
      genderStrength = `${strengths} Both partners value emotional honesty, intuition, and mutual support.`;
      genderWatchOut = `${watchOut} Guard against over-analyzing subtle tone shifts instead of addressing them directly.`;
    } else if (genderA === 'male' && genderB === 'male') {
      genderDelta = polarityBalance ? 3 : 1;
      roleSummary = polarityBalance
        ? `Complementary brotherhood polarity: ${aLabel} (${gA.planet}) and ${bLabel} (${gB.planet}) pair active momentum with reflective steadiness.`
        : `Parallel masculine drive between ${aLabel} and ${bLabel} fuels shared goals, loyalty, and decisive action.`;
      genderStrength = `${strengths} Respect for autonomy and clear action keeps trust solid.`;
      genderWatchOut = `${watchOut} Make time for open emotional check-ins beyond problem-solving.`;
    } else {
      genderDelta = polarityBalance ? 2 : 1;
      roleSummary = `${aLabel} (${gA.planet}) brings ${aRole} ${aExpressesBold ? 'active' : 'reflective'} energy alongside ${bLabel} (${gB.planet}) bringing ${bRole} ${bExpressesBold ? 'active' : 'reflective'} energy.`;
      genderStrength = `${strengths} Flexible roles let both partners show up authentically.`;
      genderWatchOut = watchOut;
    }

    const adjustedScore = clampScore(score + genderDelta);
    const flags = buildMulankFlags(adjustedScore, language);

    return {
      ...flags,
      score: adjustedScore,
      bondScores: buildMulankBondScores(adjustedScore, language),
      headline: `${aLabel} × ${bLabel}`,
      strengths: genderStrength,
      watchOut: genderWatchOut,
      genderDynamic: roleSummary,
    };
  }

  return {
    score,
    headline,
    strengths,
    watchOut,
    ...buildMulankFlags(score, language),
    bondScores: buildMulankBondScores(score, language),
  };
}
