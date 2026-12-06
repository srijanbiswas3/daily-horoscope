import { getZodiacSignById, ZodiacElement, ZodiacSignId } from './zodiac';

export interface CompatibilityResult {
  score: number;
  headline: string;
  strengths: string;
  watchOut: string;
}

const COMPLEMENTARY_ELEMENTS: Record<ZodiacElement, ZodiacElement> = {
  Fire: 'Air',
  Air: 'Fire',
  Earth: 'Water',
  Water: 'Earth',
};

export function getSignCompatibility(
  signAId: ZodiacSignId,
  signBId: ZodiacSignId
): CompatibilityResult {
  const a = getZodiacSignById(signAId);
  const b = getZodiacSignById(signBId);

  if (a.id === b.id) {
    return {
      score: 86,
      headline: `${a.name} × ${b.name}: Mirror Energy`,
      strengths: `You share the same ${a.element} instincts and ${a.rulingPlanet}-ruled drive, making unspoken understanding effortless.`,
      watchOut: `Double ${a.quality.toLowerCase()} energy can amplify stubbornness when you both want your way.`,
    };
  }

  if (a.element === b.element) {
    return {
      score: 90,
      headline: `${a.name} × ${b.name}: Natural Flow`,
      strengths: `Both ${a.element} signs speak the same emotional language, creating natural momentum and shared rhythm.`,
      watchOut: `Different modalities (${a.quality} vs ${b.quality}) mean you may pace decisions differently.`,
    };
  }

  if (COMPLEMENTARY_ELEMENTS[a.element] === b.element) {
    return {
      score: 88,
      headline: `${a.name} × ${b.name}: Magnetic Balance`,
      strengths: `${a.element} and ${b.element} energize each other—${a.name} brings ${a.rulingPlanet} spark while ${b.name} adds ${b.rulingPlanet} perspective.`,
      watchOut: 'Keep communication explicit when stress hits so differences stay exciting rather than confusing.',
    };
  }

  if (a.quality === b.quality) {
    return {
      score: 72,
      headline: `${a.name} × ${b.name}: High-Growth Tension`,
      strengths: `Both ${a.quality} signs push each other to evolve fast and challenge comfort zones.`,
      watchOut: `${a.element} and ${b.element} react differently under pressure—give each other space before debating.`,
    };
  }

  return {
    score: 76,
    headline: `${a.name} × ${b.name}: Curiosity & Contrast`,
    strengths: `${a.element} meets ${b.element}: you bring contrasting strengths that cover each other’s blind spots.`,
    watchOut: 'Expectations around routine and spontaneity need clear alignment early on.',
  };
}
