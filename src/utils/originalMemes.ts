// 100% original, owned AstroDrop planetary comics starring our 12 OG mascots.
// Zero LLM/API token cost — instant offline, vector crisp on Web, Android & iOS.
import {
  CharacterLegPose,
  CharacterMood,
  CharacterPose,
  PlanetCharacterId,
  signToPlanetCharacter,
} from '../components/PlanetCharacters';
import { COMPAT_BAND_MEMES_BANK } from './compatMemesBank';

export type ComicMood = CharacterMood;
export type ComicPose = CharacterPose;
export type ComicLegPose = CharacterLegPose;
export type MemeLayout = 'dialogue' | 'pov';

export interface OriginalMemeTemplate {
  id: string;
  tag: string;
  emoji: string;
  layout: MemeLayout;
  setup: string;
  punchline: string;
  footer: string;
  palette: 'violet' | 'gold' | 'teal' | 'rose' | 'indigo';
  leftPlanet: PlanetCharacterId;
  rightPlanet: PlanetCharacterId;
  leftLabel?: string;
  rightLabel?: string;
  setupSpeaker: 'left' | 'right';
  punchSpeaker: 'left' | 'right';
  leftMood: ComicMood;
  leftPose: ComicPose;
  leftLegs: ComicLegPose;
  rightMood: ComicMood;
  rightPose: ComicPose;
  rightLegs: ComicLegPose;
}

export function inferLegPose(mood: ComicMood, pose: ComicPose): ComicLegPose {
  if (mood === 'happy' && pose === 'armsUp') return 'jump';
  if (mood === 'panic' || (mood === 'angry' && pose === 'armsUp')) return 'run';
  if (mood === 'angry') return 'kick';
  if (mood === 'sleepy' || mood === 'tired') return 'sit';
  if (mood === 'cool' || mood === 'smug' || mood === 'sarcastic') return 'lean';
  if (pose === 'wave') return 'walk';
  return 'stand';
}

export type CompatMemeCategory = 'love' | 'marriage' | 'work' | 'friendship' | 'family';
export type CompatScoreBand = 'high' | 'good' | 'mixed' | 'low';

type MemeSeed = {
  tag: string;
  emoji: string;
  layout?: MemeLayout;
  setup: string;
  punchline: string;
  footer: string;
  leftPlanet?: PlanetCharacterId;
  coStar?: PlanetCharacterId;
  leftLabel?: string;
  rightLabel?: string;
  setupSpeaker?: 'left' | 'right';
  punchSpeaker?: 'left' | 'right';
  leftMood: ComicMood;
  leftPose: ComicPose;
  rightMood: ComicMood;
  rightPose: ComicPose;
};

const CO_STAR_FALLBACK: Record<string, PlanetCharacterId> = {
  aries: 'saturn',
  taurus: 'mercury',
  gemini: 'saturn',
  cancer: 'mars',
  leo: 'moon',
  virgo: 'jupiter',
  libra: 'mars',
  scorpio: 'mercury',
  sagittarius: 'saturn',
  capricorn: 'jupiter',
  aquarius: 'moon',
  pisces: 'saturn',
};

const SIGN_MEMES: Record<string, readonly MemeSeed[]> = {
  aries: [
    { tag: 'ARIES · MARS', emoji: '🔥', coStar: 'saturn', setup: 'Wait patiently for their reply.', punchline: 'It’s been 4 minutes. I’m flipping the table.', footer: 'Patience level: extinct', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'angry', leftPose: 'armsUp', rightMood: 'sarcastic', rightPose: 'crossed' },
    { tag: 'ARIES · FIRE', emoji: '⚡', coStar: 'mercury', setup: 'Don’t overreact — hear them out first.', punchline: 'Too late, already won the argument in the shower.', footer: 'Mars ruled behaviour', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'point', rightMood: 'tired', rightPose: 'facepalm' },
    { tag: 'ARIES · CARDINAL', emoji: '🏃', layout: 'pov', setup: 'POV: Alarm rang once at 7 AM', punchline: 'Conquering Earth by 7:15 or asleep till noon', footer: 'Zero middle gear', leftMood: 'happy', leftPose: 'armsUp', rightMood: 'shocked', rightPose: 'shrug' },
    { tag: 'ARIES · VIBE', emoji: '😤', coStar: 'venus', setup: 'Relax, we’re just playing casually.', punchline: 'Cool. Keeping score anyway. Don’t blink.', footer: 'Competitive soul', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'angry', leftPose: 'crossed', rightMood: 'sarcastic', rightPose: 'sip' },
  ],
  taurus: [
    { tag: 'TAURUS · VENUS', emoji: '🛋️', coStar: 'mars', setup: 'Bro, plans got cancelled last minute.', punchline: 'Oh nooo, what a tragedy *puts pajamas back on*.', footer: 'Inner peace restored', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'sip', rightMood: 'sarcastic', rightPose: 'shrug' },
    { tag: 'TAURUS · EARTH', emoji: '🍰', coStar: 'mercury', setup: 'Wait — were you even hungry?', punchline: 'No, until you said snacks. Now it’s personal.', footer: 'Venus priorities', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'angry', leftPose: 'point', rightMood: 'shocked', rightPose: 'wave' },
    { tag: 'TAURUS · FIXED', emoji: '🪨', coStar: 'uranus', setup: 'Can you hurry up and decide?', punchline: 'The faster you push, the slower I blink.', footer: 'Unbothered luxury', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'crossed', rightMood: 'panic', rightPose: 'armsUp' },
    { tag: 'TAURUS · MOOD', emoji: '☕', coStar: 'saturn', setup: 'Your budget says save money.', punchline: 'One little treat prevents a whole villain arc.', footer: 'Self-care math', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'sip', rightMood: 'deadpan', rightPose: 'facepalm' },
  ],
  gemini: [
    { tag: 'GEMINI · MERCURY', emoji: '💬', coStar: 'saturn', setup: 'Just reply "ok" and move on.', punchline: 'Sent 3 voice notes, 2 memes & 1 lore dump.', footer: '42 tabs open', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'typing', rightMood: 'angry', rightPose: 'facepalm' },
    { tag: 'GEMINI · AIR', emoji: '🎭', coStar: 'jupiter', setup: 'Pick ONE hobby this month.', punchline: 'Bought gear for pottery, chess & coding today.', footer: 'Curiosity wins again', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'plotting', leftPose: 'armsUp', rightMood: 'sarcastic', rightPose: 'crossed' },
    { tag: 'GEMINI · MUTABLE', emoji: '📱', coStar: 'moon', setup: 'Why are you quiet at this party?', punchline: 'Shh. Recording drama for tomorrow’s podcast.', footer: 'Mercury clocked it', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'sip', rightMood: 'shocked', rightPose: 'point' },
    { tag: 'GEMINI · VIBE', emoji: '✨', coStar: 'neptune', setup: 'What’s the plan tonight?', punchline: 'Deep rooftop philosophy OR pure chaos. Pick.', footer: 'Dual-core brain', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'cool', leftPose: 'shrug', rightMood: 'happy', rightPose: 'wave' },
  ],
  cancer: [
    { tag: 'CANCER · MOON', emoji: '😭', coStar: 'mars', setup: 'Are you over that text from 2021?', punchline: 'Yeah totally… *still crying in 4K*.', footer: 'Soft shell, permanent memory', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sad', leftPose: 'sip', rightMood: 'sarcastic', rightPose: 'crossed' },
    { tag: 'CANCER · WATER', emoji: '🏠', coStar: 'mercury', setup: 'Did you drink water today?', punchline: 'No, but I checked if my 4 favorite people ate.', footer: 'Caretaker mode', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'love', leftPose: 'wave', rightMood: 'shocked', rightPose: 'facepalm' },
    { tag: 'CANCER · CARDINAL', emoji: '🫧', coStar: 'sun', setup: 'Did my "k" sound weird?', punchline: 'Yes. Re-evaluating our whole friendship now.', footer: 'Tone radar: 100%', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sad', leftPose: 'crossed', rightMood: 'panic', rightPose: 'shrug' },
    { tag: 'CANCER · MOOD', emoji: '🍵', coStar: 'venus', setup: 'How’s the mood today?', punchline: 'Step 1: feel everything. Step 2: rain playlist.', footer: 'Moon-ruled evening', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sleepy', leftPose: 'sip', rightMood: 'happy', rightPose: 'chill' },
  ],
  leo: [
    { tag: 'LEO · SUN', emoji: '😎', coStar: 'saturn', setup: 'Do you even care about compliments?', punchline: 'Nah. Still replaying one from 3 months ago.', footer: 'Solar-powered ego', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'cool', leftPose: 'crossed', rightMood: 'sarcastic', rightPose: 'point' },
    { tag: 'LEO · FIRE', emoji: '🎬', layout: 'pov', setup: 'POV: Walking to the kitchen for water', punchline: 'Slow-mo movie entrance required', footer: 'Lighting matters', leftMood: 'cool', leftPose: 'wave', rightMood: 'deadpan', rightPose: 'shrug' },
    { tag: 'LEO · FIXED', emoji: '👑', coStar: 'moon', setup: 'Wait — I thought you were furious?', punchline: 'I AM. Still ordered your favorite snack though.', footer: 'Warmth over pride', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'angry', leftPose: 'sip', rightMood: 'love', rightPose: 'armsUp' },
    { tag: 'LEO · VIBE', emoji: '✨', coStar: 'venus', setup: 'Group chat forgot to hype the plan.', punchline: 'Fine. Carrying the energy AND the playlist.', footer: 'Sun sign duties', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'armsUp', rightMood: 'happy', rightPose: 'wave' },
  ],
  virgo: [
    { tag: 'VIRGO · MERCURY', emoji: '📝', coStar: 'jupiter', setup: 'Let’s keep today totally unplanned.', punchline: 'Give me 5 mins to color-code the chill day.', footer: 'Organized panic', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'plotting', leftPose: 'typing', rightMood: 'tired', rightPose: 'facepalm' },
    { tag: 'VIRGO · EARTH', emoji: '🔍', coStar: 'mars', setup: 'Just skim my 4-page draft.', punchline: 'Done. Fixed 17 typos and a font crime.', footer: 'Love language: editing', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'point', rightMood: 'shocked', rightPose: 'shrug' },
    { tag: 'VIRGO · MUTABLE', emoji: '🧠', coStar: 'moon', setup: 'Try turning your brain off tonight.', punchline: 'Making a 6-step checklist for relaxing.', footer: 'Precision brain', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'typing', rightMood: 'sad', rightPose: 'facepalm' },
    { tag: 'VIRGO · MOOD', emoji: '🌿', coStar: 'rahu', setup: 'It’s fine if the desk is messy.', punchline: 'I am literally vibrating with anger right now.', footer: 'Quiet perfectionist', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'angry', leftPose: 'crossed', rightMood: 'smug', rightPose: 'shrug' },
  ],
  libra: [
    { tag: 'LIBRA · VENUS', emoji: '⚖️', coStar: 'mars', setup: 'Just pick one pasta already!', punchline: 'Stop yelling! This is a Supreme Court case.', footer: 'Indecision queen/king', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'panic', leftPose: 'shrug', rightMood: 'angry', rightPose: 'point' },
    { tag: 'LIBRA · AIR', emoji: '🕊️', coStar: 'pluto', setup: 'Whose side are you on in this drama?', punchline: 'Telling BOTH sides "omg I totally get you".', footer: 'Diplomacy expert', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'wave', rightMood: 'shocked', rightPose: 'point' },
    { tag: 'LIBRA · CARDINAL', emoji: '🪞', coStar: 'mercury', setup: 'Why didn’t you reply "no worries"?', punchline: 'Spent 9 minutes debating `!` vs `.`.', footer: 'Harmony math', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sad', leftPose: 'typing', rightMood: 'deadpan', rightPose: 'facepalm' },
    { tag: 'LIBRA · VIBE', emoji: '🎀', coStar: 'saturn', setup: 'Did you need another notebook?', punchline: 'It matched my desk. Obviously too pretty to use.', footer: 'Venus approved', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'love', leftPose: 'armsUp', rightMood: 'sarcastic', rightPose: 'sip' },
  ],
  scorpio: [
    { tag: 'SCORPIO · MARS', emoji: '🦂', coStar: 'mercury', setup: 'Did you believe their tiny excuse?', punchline: 'Smiled politely. Silently opened the vault.', footer: 'Memory: permanent', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'plotting', leftPose: 'sip', rightMood: 'shocked', rightPose: 'shrug' },
    { tag: 'SCORPIO · WATER', emoji: '🕵️', coStar: 'sun', setup: 'You barely speak in group chats.', punchline: 'Collecting receipts for real friends only.', footer: 'Selective trust', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'crossed', rightMood: 'happy', rightPose: 'wave' },
    { tag: 'SCORPIO · FIXED', emoji: '🌑', coStar: 'moon', setup: 'Are you okay? You look quiet.', punchline: 'I’m fine. Entering my villain rebirth arc.', footer: 'All or nothing', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'angry', leftPose: 'chill', rightMood: 'panic', rightPose: 'point' },
    { tag: 'SCORPIO · MOOD', emoji: '🔮', coStar: 'rahu', setup: 'How did you even figure that out?', punchline: 'Vibes. And noticing one eyebrow twitch.', footer: 'No explanations given', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'point', rightMood: 'shocked', rightPose: 'armsUp' },
  ],
  sagittarius: [
    { tag: 'SAGITTARIUS · JUPITER', emoji: '🏹', coStar: 'saturn', setup: 'Thought you were saving money?', punchline: 'Booking flights to a city I can’t pronounce.', footer: 'Freedom > budget', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'typing', rightMood: 'angry', rightPose: 'facepalm' },
    { tag: 'SAGITTARIUS · FIRE', emoji: '🎒', coStar: 'moon', setup: 'Be brutally honest with me.', punchline: 'You weren’t ready for this 45-min TED Talk.', footer: 'Zero filter, big heart', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'point', rightMood: 'sad', rightPose: 'shrug' },
    { tag: 'SAGITTARIUS · MUTABLE', emoji: '🗺️', coStar: 'mercury', setup: 'Quick 10-min coffee?', punchline: '3 hours later: solved the meaning of life.', footer: 'Jupiter expansion', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'sip', rightMood: 'love', rightPose: 'armsUp' },
    { tag: 'SAGITTARIUS · VIBE', emoji: '😄', coStar: 'mars', setup: 'Everyone’s panicking about deadlines.', punchline: 'Perfect time for one wildly inappropriate joke.', footer: 'Coping via humour', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'wave', rightMood: 'panic', rightPose: 'facepalm' },
  ],
  capricorn: [
    { tag: 'CAPRICORN · SATURN', emoji: '⛰️', coStar: 'jupiter', setup: 'Taking the weekend off?', punchline: 'Sure. Just fixing my 5-year roadmap.', footer: 'CEO of resting later', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'deadpan', leftPose: 'typing', rightMood: 'sarcastic', rightPose: 'sip' },
    { tag: 'CAPRICORN · EARTH', emoji: '📊', coStar: 'uranus', setup: 'Why not just wing it today?', punchline: 'Hilarious. Now let me review Plan B, C & D.', footer: 'Saturn discipline', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'crossed', rightMood: 'happy', rightPose: 'shrug' },
    { tag: 'CAPRICORN · CARDINAL', emoji: '🧱', coStar: 'venus', setup: 'Say something romantic once!', punchline: '"Text me when you reach home safely."', footer: 'Dry humour, deep loyalty', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'cool', leftPose: 'point', rightMood: 'love', rightPose: 'wave' },
    { tag: 'CAPRICORN · MOOD', emoji: '⏳', coStar: 'mars', setup: 'WHY is nobody panicking?!', punchline: 'I finished yesterday. Sipping chai.', footer: 'Built for the long game', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'smug', leftPose: 'sip', rightMood: 'angry', rightPose: 'armsUp' },
  ],
  aquarius: [
    { tag: 'AQUARIUS · SATURN', emoji: '🛸', coStar: 'moon', setup: 'Free to hang out today?', punchline: '*ghosts 3 business days to think about space*', footer: 'Friendly alien energy', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'cool', leftPose: 'wave', rightMood: 'sad', rightPose: 'shrug' },
    { tag: 'AQUARIUS · AIR', emoji: '💡', coStar: 'venus', setup: 'Everyone loves that new trend!', punchline: 'Awesome, instantly lost all interest.', footer: 'Plot twist thinker', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sarcastic', leftPose: 'crossed', rightMood: 'shocked', rightPose: 'point' },
    { tag: 'AQUARIUS · FIXED', emoji: '📡', coStar: 'mercury', setup: 'Did you read my message?!', punchline: 'Replied passionately… purely in my brain.', footer: 'Wi-Fi heart, airplane mode', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'shrug', rightMood: 'angry', rightPose: 'facepalm' },
    { tag: 'AQUARIUS · VIBE', emoji: '🌌', coStar: 'jupiter', setup: 'Can I vent emotionally?', punchline: 'Here’s a logical blueprint & zero hugs.', footer: 'Cool exterior, real loyalty', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'deadpan', leftPose: 'point', rightMood: 'sad', rightPose: 'chill' },
  ],
  pisces: [
    { tag: 'PISCES · JUPITER', emoji: '🐟', coStar: 'saturn', setup: 'Finish that 10-minute task!', punchline: 'Daydreamed a trilogy with end credits.', footer: 'Imagination: unlimited', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sleepy', leftPose: 'chill', rightMood: 'angry', rightPose: 'shrug' },
    { tag: 'PISCES · WATER', emoji: '🎧', coStar: 'moon', setup: 'Thought you slept early?', punchline: '2 AM sad songs over an imaginary breakup.', footer: 'Main-character tears', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'sad', leftPose: 'sip', rightMood: 'shocked', rightPose: 'facepalm' },
    { tag: 'PISCES · MUTABLE', emoji: '🎨', coStar: 'mars', setup: 'Why do you look drained?', punchline: 'Absorbed 14 people’s feelings in 0.4s.', footer: 'Empath tax', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'tired', leftPose: 'shrug', rightMood: 'happy', rightPose: 'wave' },
    { tag: 'PISCES · MOOD', emoji: '🌊', coStar: 'mercury', setup: 'Are you even listening?', punchline: 'To you AND three parallel timelines, yes.', footer: 'Intuition online', setupSpeaker: 'right', punchSpeaker: 'left', leftMood: 'happy', leftPose: 'chill', rightMood: 'sarcastic', rightPose: 'point' },
  ],
};

const PALETTES: readonly OriginalMemeTemplate['palette'][] = ['violet', 'gold', 'teal', 'rose', 'indigo'];

function deterministicIndex(seed: string, length: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return length > 0 ? h % length : 0;
}

export function getCompatScoreBand(score: number): CompatScoreBand {
  if (score >= 78) return 'high';
  if (score >= 60) return 'good';
  if (score >= 42) return 'mixed';
  return 'low';
}

/**
 * Exactly 1 deterministic Daily Meme per sign per day starring the user's ruling planet
 * character talking to a co-star planet. Zero API/LLM tokens consumed.
 */
export function getOriginalDailyMeme(
  signId: string,
  dateIso: string
): OriginalMemeTemplate {
  const key = signId.trim().toLowerCase();
  const list = SIGN_MEMES[key] ?? SIGN_MEMES.aries;
  const idx = deterministicIndex(`${key}:${dateIso}`, list.length);
  const raw = list[idx];
  const leftPlanet = raw.leftPlanet ?? signToPlanetCharacter(key);
  const rawCoStar = raw.coStar ?? CO_STAR_FALLBACK[key] ?? 'moon';
  // Ensure co-star is a distinct planet character (avoid duplicate twins if needed)
  const rightPlanet: PlanetCharacterId =
    rawCoStar === leftPlanet ? 'moon' : rawCoStar;

  const setupSpeaker: 'left' | 'right' = raw.setupSpeaker ?? 'left';
  const punchSpeaker: 'left' | 'right' =
    raw.punchSpeaker ?? (setupSpeaker === 'left' ? 'right' : 'left');

  return {
    id: `${key}:${dateIso}:${idx}`,
    tag: raw.tag,
    emoji: raw.emoji,
    layout: raw.layout ?? 'dialogue',
    setup: raw.setup,
    punchline: raw.punchline,
    footer: raw.footer,
    palette: PALETTES[idx % PALETTES.length],
    leftPlanet,
    rightPlanet,
    leftLabel: raw.leftLabel,
    rightLabel: raw.rightLabel,
    setupSpeaker,
    punchSpeaker,
    leftMood: raw.leftMood,
    leftPose: raw.leftPose,
    leftLegs: inferLegPose(raw.leftMood, raw.leftPose),
    rightMood: raw.rightMood,
    rightPose: raw.rightPose,
    rightLegs: inferLegPose(raw.rightMood, raw.rightPose),
  };
}

/**
 * Deterministic, score-reactive Compatibility Meme starring BOTH people's ruling planet
 * characters reacting with real emotions (`angry`, `sad`, `happy`, `sarcastic`, `love`, etc.).
 * Zero API/LLM tokens consumed — safe even at 100k+ daily users.
 */
export function getOriginalCompatMeme(
  category: CompatMemeCategory,
  pairKey: string,
  score = 65,
  planetA: PlanetCharacterId = 'mars',
  planetB: PlanetCharacterId = 'venus'
): OriginalMemeTemplate {
  const band = getCompatScoreBand(score);
  const pool =
    COMPAT_BAND_MEMES_BANK[category]?.[band] ?? COMPAT_BAND_MEMES_BANK.love[band];
  const idx = deterministicIndex(`${category}:${band}:${pairKey}`, pool.length);
  const entry = pool[idx];
  const paletteMap: Record<CompatScoreBand, OriginalMemeTemplate['palette']> = {
    high: 'rose',
    good: 'teal',
    mixed: 'indigo',
    low: 'gold',
  };

  return {
    id: `compat:${category}:${band}:${pairKey}:${idx}`,
    tag: `${entry.tag} · ${score}%`,
    emoji: entry.emoji,
    layout: 'dialogue',
    setup: entry.setup,
    punchline: entry.punchline,
    footer: entry.footer,
    palette: paletteMap[band],
    leftPlanet: planetA,
    rightPlanet: planetB,
    setupSpeaker: entry.setupSpeaker ?? 'left',
    punchSpeaker:
      entry.punchSpeaker ?? ((entry.setupSpeaker ?? 'left') === 'left' ? 'right' : 'left'),
    leftMood: entry.leftMood,
    leftPose: entry.leftPose,
    leftLegs: entry.leftLegs,
    rightMood: entry.rightMood,
    rightPose: entry.rightPose,
    rightLegs: entry.rightLegs,
  };
}
