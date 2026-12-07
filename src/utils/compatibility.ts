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
  genderB?: SignGender
): CompatibilityResult {
  const a = getZodiacSignById(signAId);
  const b = getZodiacSignById(signBId);

  let base: CompatibilityResult;

  if (a.id === b.id) {
    base = {
      score: 86,
      headline: `${a.name} × ${b.name}: Mirror Energy`,
      strengths: `You share the same ${a.element} instincts and ${a.rulingPlanet}-ruled drive, making unspoken understanding effortless.`,
      watchOut: `Double ${a.quality.toLowerCase()} energy can amplify stubbornness when you both want your way.`,
    };
  } else if (a.element === b.element) {
    base = {
      score: 90,
      headline: `${a.name} × ${b.name}: Natural Flow`,
      strengths: `Both ${a.element} signs speak the same emotional language, creating natural momentum and shared rhythm.`,
      watchOut: `Different modalities (${a.quality} vs ${b.quality}) mean you may pace decisions differently.`,
    };
  } else if (COMPLEMENTARY_ELEMENTS[a.element] === b.element) {
    base = {
      score: 88,
      headline: `${a.name} × ${b.name}: Magnetic Balance`,
      strengths: `${a.element} and ${b.element} energize each other—${a.name} brings ${a.rulingPlanet} spark while ${b.name} adds ${b.rulingPlanet} perspective.`,
      watchOut: 'Keep communication explicit when stress hits so differences stay exciting rather than confusing.',
    };
  } else if (a.quality === b.quality) {
    base = {
      score: 72,
      headline: `${a.name} × ${b.name}: High-Growth Tension`,
      strengths: `Both ${a.quality} signs push each other to evolve fast and challenge comfort zones.`,
      watchOut: `${a.element} and ${b.element} react differently under pressure—give each other space before debating.`,
    };
  } else {
    base = {
      score: 76,
      headline: `${a.name} × ${b.name}: Curiosity & Contrast`,
      strengths: `${a.element} meets ${b.element}: you bring contrasting strengths that cover each other’s blind spots.`,
      watchOut: 'Expectations around routine and spontaneity need clear alignment early on.',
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
  genderB?: SignGender
): CompatibilityResult {
  const mA = Math.min(9, Math.max(1, Math.trunc(mulankA)));
  const mB = Math.min(9, Math.max(1, Math.trunc(mulankB)));
  const gA = MULANK_GRAHA[mA];
  const gB = MULANK_GRAHA[mB];

  const relAB = getMulankRelation(mA, mB);
  const relBA = getMulankRelation(mB, mA);

  let score = 75;
  let headline = `Mulank ${mA} × Mulank ${mB}: Balanced Alignment`;
  let strengths = `${gA.planet} and ${gB.planet} bring complementary life lessons and steady mutual respect.`;
  let watchOut = 'Clear communication around expectations keeps small misunderstandings from lingering.';

  if (mA === mB) {
    score = 86;
    headline = `Mulank ${mA} × Mulank ${mB}: Mirror Resonance`;
    strengths = `Both ruled by ${gA.planet}, you share instinctive priorities, pacing, and values.`;
    watchOut = `Double ${gA.planet} traits can amplify stubbornness when both want to lead.`;
  } else if (relAB === 'friend' && relBA === 'friend') {
    score = 92;
    headline = `Mulank ${mA} × Mulank ${mB}: Graha Mitra (Strong Harmony)`;
    strengths = `${gA.planet} and ${gB.planet} are natural Vedic allies (Mitra), creating effortless trust and support.`;
    watchOut = 'Stay intentional with shared goals so comfort doesn’t turn into complacency.';
  } else if (
    (relAB === 'friend' && relBA === 'neutral') ||
    (relAB === 'neutral' && relBA === 'friend')
  ) {
    score = 83;
    headline = `Mulank ${mA} × Mulank ${mB}: Supportive Flow`;
    strengths = `${gA.planet} and ${gB.planet} blend smoothly—one sparks initiative while the other brings calm.`;
    watchOut = 'Give each other space for different decision speeds under stress.';
  } else if (relAB === 'enemy' && relBA === 'enemy') {
    score = 58;
    headline = `Mulank ${mA} × Mulank ${mB}: Karmic Contrast`;
    strengths = `${gA.planet} and ${gB.planet} challenge each other to grow beyond comfort zones.`;
    watchOut = 'Vedic Shatru (opposing) planetary energy means patience and boundaries are essential.';
  } else if (relAB === 'enemy' || relBA === 'enemy') {
    score = 68;
    headline = `Mulank ${mA} × Mulank ${mB}: Growth Through Contrast`;
    strengths = `Contrasting rhythms between ${gA.planet} and ${gB.planet} keep the dynamic intriguing.`;
    watchOut = 'One-sided friction can surface if unspoken expectations build up.';
  }

  if (genderA && genderB) {
    const aLabel = `Mulank ${mA} (${GENDER_LABELS[genderA]})`;
    const bLabel = `Mulank ${mB} (${GENDER_LABELS[genderB]})`;
    const polarityBalance = gA.activePolarity !== gB.activePolarity;
    const adjustedScore = Math.min(
      99,
      Math.max(50, score + (polarityBalance ? 2 : 1))
    );

    const genderDynamic = polarityBalance
      ? `${aLabel} (${gA.planet}) and ${bLabel} (${gB.planet}) create balanced Yin–Yang polarity, blending drive with emotional grounding.`
      : `${aLabel} (${gA.planet}) and ${bLabel} (${gB.planet}) share parallel ${
          gA.activePolarity ? 'active' : 'receptive'
        } energy — taking turns leading keeps harmony high.`;

    return {
      score: adjustedScore,
      headline: `${aLabel} × ${bLabel}`,
      strengths,
      watchOut,
      genderDynamic,
    };
  }

  return { score, headline, strengths, watchOut };
}
