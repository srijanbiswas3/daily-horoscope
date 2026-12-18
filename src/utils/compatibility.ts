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
  language: 'en' | 'hi' | 'es' | 'fr' = 'en'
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
          : language === 'es'
          ? `${a.name} × ${b.name}: Energía Espejo`
          : language === 'fr'
          ? `${a.name} × ${b.name} : Énergie Miroir`
          : `${a.name} × ${b.name}: Mirror Energy`,
      strengths:
        language === 'hi'
          ? `आप दोनों में ${a.element} तत्व और ${a.rulingPlanet} के गुण समान हैं, जिससे आपसी समझ सहज होती है।`
          : language === 'es'
          ? `Comparten los mismos instintos de ${a.element} e impulso de ${a.rulingPlanet}, logrando entendimiento natural.`
          : language === 'fr'
          ? `Vous partagez les mêmes instincts ${a.element} et l’élan de ${a.rulingPlanet}, créant une complicité intuitive.`
          : `You share the same ${a.element} instincts and ${a.rulingPlanet}-ruled drive, making unspoken understanding effortless.`,
      watchOut:
        language === 'hi'
          ? `एक जैसी प्रवृत्ति होने से कभी-कभी ज़िद या मतभेद बढ़ सकते हैं।`
          : language === 'es'
          ? `La doble energía puede intensificar la terquedad cuando ambos quieren liderar.`
          : language === 'fr'
          ? `Une double énergie peut accentuer l’entêtement lorsque chacun veut avoir raison.`
          : `Double ${a.quality.toLowerCase()} energy can amplify stubbornness when you both want your way.`,
    };
  } else if (a.element === b.element) {
    base = {
      score: 90,
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: स्वाभाविक तालमेल`
          : language === 'es'
          ? `${a.name} × ${b.name}: Flujo Natural`
          : language === 'fr'
          ? `${a.name} × ${b.name} : Harmonie Naturelle`
          : `${a.name} × ${b.name}: Natural Flow`,
      strengths:
        language === 'hi'
          ? `दोनों ${a.element} राशियाँ होने से भावनात्मक लय और तालमेल स्वाभाविक रूप से मजबूत रहता है।`
          : language === 'es'
          ? `Ambos signos de ${a.element} hablan el mismo lenguaje emocional, creando impulso natural.`
          : language === 'fr'
          ? `Les deux signes ${a.element} parlent le même langage émotionnel, favorisant un bel élan.`
          : `Both ${a.element} signs speak the same emotional language, creating natural momentum and shared rhythm.`,
      watchOut:
        language === 'hi'
          ? `अलग स्वभाव (${a.quality} बनाम ${b.quality}) के कारण निर्णय लेने की गति अलग हो सकती है।`
          : language === 'es'
          ? `Diferentes modalidades (${a.quality} vs ${b.quality}) implican distintos ritmos al decidir.`
          : language === 'fr'
          ? `Des modalités différentes (${a.quality} vs ${b.quality}) peuvent créer des rythmes distincts.`
          : `Different modalities (${a.quality} vs ${b.quality}) mean you may pace decisions differently.`,
    };
  } else if (COMPLEMENTARY_ELEMENTS[a.element] === b.element) {
    base = {
      score: 88,
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: आकर्षक संतुलन`
          : language === 'es'
          ? `${a.name} × ${b.name}: Equilibrio Magnético`
          : language === 'fr'
          ? `${a.name} × ${b.name} : Équilibre Magnétique`
          : `${a.name} × ${b.name}: Magnetic Balance`,
      strengths:
        language === 'hi'
          ? `${a.element} और ${b.element} एक-दूसरे को ऊर्जा देते हैं—${a.name} में ${a.rulingPlanet} की चमक और ${b.name} में ${b.rulingPlanet} की समझ है।`
          : language === 'es'
          ? `${a.element} y ${b.element} se potencian mutuamente—${a.name} aporta chispa y ${b.name} perspectiva.`
          : language === 'fr'
          ? `${a.element} et ${b.element} s’équilibrent—${a.name} apporte l’étincelle et ${b.name} le recul.`
          : `${a.element} and ${b.element} energize each other—${a.name} brings ${a.rulingPlanet} spark while ${b.name} adds ${b.rulingPlanet} perspective.`,
      watchOut:
        language === 'hi'
          ? 'तनाव के समय स्पष्ट संवाद बनाए रखें ताकि मतभेद उलझन न बनें।'
          : language === 'es'
          ? 'Mantengan comunicación clara bajo estrés para que las diferencias sigan siendo emocionantes.'
          : language === 'fr'
          ? 'Gardez une communication claire sous stress afin que vos différences restent enrichissantes.'
          : 'Keep communication explicit when stress hits so differences stay exciting rather than confusing.',
    };
  } else if (a.quality === b.quality) {
    base = {
      score: 72,
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: प्रगतिशील चुनौती`
          : language === 'es'
          ? `${a.name} × ${b.name}: Tensión de Crecimiento`
          : language === 'fr'
          ? `${a.name} × ${b.name} : Défi Stimulant`
          : `${a.name} × ${b.name}: High-Growth Tension`,
      strengths:
        language === 'hi'
          ? `दोनों ${a.quality} राशियाँ एक-दूसरे को आगे बढ़ने और नई ऊंचाइयों तक पहुंचने के लिए प्रेरित करती हैं।`
          : language === 'es'
          ? `Ambos signos ${a.quality} se impulsan mutuamente a crecer y salir de su zona de confort.`
          : language === 'fr'
          ? `Les deux signes ${a.quality} se poussent mutuellement à évoluer et sortir de leur zone de confort.`
          : `Both ${a.quality} signs push each other to evolve fast and challenge comfort zones.`,
      watchOut:
        language === 'hi'
          ? `${a.element} और ${b.element} दबाव में अलग प्रतिक्रिया देते हैं—बहस से पहले थोड़ा समय लें।`
          : language === 'es'
          ? `${a.element} y ${b.element} reaccionan distinto bajo presión—dense espacio antes de debatir.`
          : language === 'fr'
          ? `${a.element} et ${b.element} réagissent différemment sous pression—prenez du recul avant d’échanger.`
          : `${a.element} and ${b.element} react differently under pressure—give each other space before debating.`,
    };
  } else {
    base = {
      score: 76,
      headline:
        language === 'hi'
          ? `${a.name} × ${b.name}: जिज्ञासा और विविधता`
          : language === 'es'
          ? `${a.name} × ${b.name}: Curiosidad y Contraste`
          : language === 'fr'
          ? `${a.name} × ${b.name} : Curiosité & Contraste`
          : `${a.name} × ${b.name}: Curiosity & Contrast`,
      strengths:
        language === 'hi'
          ? `${a.element} और ${b.element} का मेल एक-दूसरे की कमियों को पूरा करता है और नया दृष्टिकोण देता है।`
          : language === 'es'
          ? `${a.element} y ${b.element} aportan fortalezas distintas que cubren los puntos ciegos del otro.`
          : language === 'fr'
          ? `${a.element} et ${b.element} unissent des forces complémentaires qui enrichissent votre lien.`
          : `${a.element} meets ${b.element}: you bring contrasting strengths that cover each other’s blind spots.`,
      watchOut:
        language === 'hi'
          ? 'दिनचर्या और अपेक्षाओं को लेकर शुरुआत से ही स्पष्ट तालमेल रखें।'
          : language === 'es'
          ? 'Alineen expectativas sobre rutina y espontaneidad desde el inicio.'
          : language === 'fr'
          ? 'Accordez dès le début vos attentes entre routine et spontanéité.'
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
  language: 'en' | 'hi' | 'es' | 'fr' = 'en'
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
      : language === 'es'
      ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Afinidad Equilibrada`
      : language === 'fr'
      ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB} : Équilibre`
      : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Balanced Alignment`;
  let strengths =
    language === 'hi'
      ? `${pA} और ${pB} एक-दूसरे को संतुलित सीख और आपसी सम्मान देते हैं।`
      : language === 'es'
      ? `${pA} y ${pB} aportan aprendizajes complementarios y respeto mutuo.`
      : language === 'fr'
      ? `${pA} et ${pB} s’apportent respect mutuel et complémentarité.`
      : `${pA} and ${pB} bring complementary life lessons and steady mutual respect.`;
  let watchOut =
    language === 'hi'
      ? 'अपेक्षाओं पर स्पष्ट संवाद छोटी गलतफहमियों को दूर रखता है।'
      : language === 'es'
      ? 'La comunicación clara evita que pequeños malentendidos crezcan.'
      : language === 'fr'
      ? 'Une communication claire évite les malentendus.'
      : 'Clear communication around expectations keeps small misunderstandings from lingering.';

  if (mA === mB) {
    score = 86;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: समान ऊर्जा`
        : language === 'es'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Resonancia Espejo`
        : language === 'fr'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB} : Résonance Miroir`
        : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Mirror Resonance`;
    strengths =
      language === 'hi'
        ? `दोनों पर ${pA} का प्रभाव होने से प्राथमिकताएं और मूल्य काफी मिलते हैं।`
        : language === 'es'
        ? `Ambos regidos por ${pA}, comparten prioridades, ritmo y valores.`
        : language === 'fr'
        ? `Tous deux guidés par ${pA}, vous partagez priorités et valeurs.`
        : `Both ruled by ${pA}, you share instinctive priorities, pacing, and values.`;
    watchOut =
      language === 'hi'
        ? `एक ही ग्रह ${pA} का दोहरा प्रभाव कभी-कभी ज़िद बढ़ा सकता है।`
        : language === 'es'
        ? `La doble energía de ${pA} puede aumentar la terquedad.`
        : language === 'fr'
        ? `La double énergie de ${pA} peut accentuer l’entêtement.`
        : `Double ${pA} traits can amplify stubbornness when both want to lead.`;
  } else if (relAB === 'friend' && relBA === 'friend') {
    score = 92;
    headline =
      system === 'western'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: ${language === 'hi' ? 'स्वाभाविक सामंजस्य' : language === 'es' ? 'Armonía Natural' : language === 'fr' ? 'Harmonie Naturelle' : 'Natural Harmony'}`
        : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Graha Mitra`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} मित्र भाव में हैं, जिससे विश्वास और सहयोग सहज रहता है।`
        : language === 'es'
        ? `${pA} y ${pB} se alinean con naturalidad, creando confianza y apoyo.`
        : language === 'fr'
        ? `${pA} et ${pB} s’accordent naturellement, créant confiance et soutien.`
        : system === 'western'
        ? `${pA} and ${pB} energies align naturally, creating effortless trust and support.`
        : `${pA} and ${pB} are natural Vedic allies (Mitra), creating effortless trust and support.`;
    watchOut =
      language === 'hi'
        ? 'साझा लक्ष्यों में सक्रिय रहें ताकि सहजता आलस्य में न बदले।'
        : language === 'es'
        ? 'Mantengan metas activas para que la comodidad no se vuelva rutina.'
        : language === 'fr'
        ? 'Gardez des objectifs communs pour éviter la routine.'
        : 'Stay intentional with shared goals so comfort doesn’t turn into complacency.';
  } else if (
    (relAB === 'friend' && relBA === 'neutral') ||
    (relAB === 'neutral' && relBA === 'friend')
  ) {
    score = 83;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: सहयोगी प्रवाह`
        : language === 'es'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Flujo de Apoyo`
        : language === 'fr'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB} : Élan Complémentaire`
        : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Supportive Flow`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} का संगम बहुत सहज है—एक पहल करता है और दूसरा संतुलन लाता है।`
        : language === 'es'
        ? `${pA} y ${pB} se combinan bien—uno impulsa y el otro aporta calma.`
        : language === 'fr'
        ? `${pA} et ${pB} s’équilibrent—l’un lance l’action et l’autre apporte le calme.`
        : `${pA} and ${pB} blend smoothly—one sparks initiative while the other brings calm.`;
    watchOut =
      language === 'hi'
        ? 'तनाव के समय निर्णय की अलग गति को समझें।'
        : language === 'es'
        ? 'Respeten distintos tiempos al tomar decisiones.'
        : language === 'fr'
        ? 'Respectez le rythme de décision de chacun.'
        : 'Give each other space for different decision speeds under stress.';
  } else if (relAB === 'enemy' && relBA === 'enemy') {
    score = 58;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: विपरीत आकर्षण`
        : language === 'es'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Contraste Dinámico`
        : language === 'fr'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB} : Contraste Fort`
        : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Dynamic Contrast`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} एक-दूसरे को अपने दायरे से बाहर निकलकर बढ़ने की प्रेरणा देते हैं।`
        : language === 'es'
        ? `${pA} y ${pB} se retan mutuamente a crecer.`
        : language === 'fr'
        ? `${pA} et ${pB} se stimulent mutuellement pour évoluer.`
        : `${pA} and ${pB} challenge each other to grow beyond comfort zones.`;
    watchOut =
      language === 'hi'
        ? 'विपरीत ग्रह ऊर्जा के कारण धैर्य और स्पष्ट सीमाएं बहुत आवश्यक हैं।'
        : language === 'es'
        ? 'Las energías opuestas requieren paciencia y límites claros.'
        : language === 'fr'
        ? 'Des énergies opposées demandent patience et respect des limites.'
        : system === 'western'
        ? 'Opposing ruling energies mean patience and clear boundaries are essential.'
        : 'Vedic Shatru (opposing) planetary energy means patience and boundaries are essential.';
  } else if (relAB === 'enemy' || relBA === 'enemy') {
    score = 68;
    headline =
      language === 'hi'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: अनुभव से विकास`
        : language === 'es'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Crecimiento por Contraste`
        : language === 'fr'
        ? `${labelPrefix} ${mA} × ${labelPrefix} ${mB} : Évolution par le Contraste`
        : `${labelPrefix} ${mA} × ${labelPrefix} ${mB}: Growth Through Contrast`;
    strengths =
      language === 'hi'
        ? `${pA} और ${pB} की अलग लय रिश्ते को रोचक बनाए रखती है।`
        : language === 'es'
        ? `Los ritmos distintos entre ${pA} y ${pB} mantienen viva la curiosidad.`
        : language === 'fr'
        ? `Les rythmes contrastés entre ${pA} et ${pB} gardent la relation vivante.`
        : `Contrasting rhythms between ${pA} and ${pB} keep the dynamic intriguing.`;
    watchOut =
      language === 'hi'
        ? 'अनकही अपेक्षाओं को समय पर साझा करना तनाव कम करेगा।'
        : language === 'es'
        ? 'Hablen de expectativas antes de que se acumule tensión.'
        : language === 'fr'
        ? 'Exprimez vos attentes avant que les tensions ne s’accumulent.'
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
