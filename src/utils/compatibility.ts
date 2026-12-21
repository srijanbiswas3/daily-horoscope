import { getZodiacSignById, ZodiacElement, ZodiacSignId, ZodiacSignInfo } from './zodiac';

export type SignGender = 'male' | 'female' | 'nonbinary';

export interface CompatibilityResult {
  score: number;
  headline: string;
  strengths: string;
  watchOut: string;
  genderDynamic?: string;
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
      scoreDelta: 1,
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

  let base: CompatibilityResult;

  if (a.id === b.id) {
    base = {
      score: 86,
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
    base = {
      score: 90,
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
    base = {
      score: 88,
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
    base = {
      score: 72,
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
    base = {
      score: 76,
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
    return {
      ...base,
      score: Math.min(99, Math.max(50, base.score + genderInfo.scoreDelta)),
      headline: `${a.name} (${GENDER_LABELS[genderA]}) × ${b.name} (${GENDER_LABELS[genderB]})`,
      genderDynamic: genderInfo.dynamic,
    };
  }

  return base;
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

  let score = 75;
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
    score = 86;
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
    score = 92;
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
    score = 83;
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
    score = 58;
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
    score = 68;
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

    const adjustedScore = Math.min(99, Math.max(50, score + genderDelta));

    return {
      score: adjustedScore,
      headline: `${aLabel} × ${bLabel}`,
      strengths: genderStrength,
      watchOut: genderWatchOut,
      genderDynamic: roleSummary,
    };
  }

  return { score, headline, strengths, watchOut };
}
