// 100% original, owned AstroDrop meme templates — zero third-party Reddit/meme-api dependencies.
// Rotates deterministically by local date & sign (or category + pair key) so every card is fresh,
// brand-safe, instant offline, and free of copyright/deleted-author risks.

export interface OriginalMemeTemplate {
  id: string;
  tag: string;
  emoji: string;
  setup: string;
  punchline: string;
  footer: string;
  palette: 'violet' | 'gold' | 'teal' | 'rose' | 'indigo';
}

export type CompatMemeCategory = 'love' | 'marriage' | 'work' | 'friendship' | 'family';

const SIGN_MEMES: Record<string, readonly Omit<OriginalMemeTemplate, 'id' | 'palette'>[]> = {
  aries: [
    { tag: 'ARIES · MARS', emoji: '🔥', setup: 'Me: "I will wait patiently for their reply."', punchline: 'Also me 4 minutes later: drafting 3 backup plans and a career pivot.', footer: 'Patience level: pending' },
    { tag: 'ARIES · FIRE', emoji: '⚡', setup: 'Friend: "Don’t overreact, just hear them out."', punchline: 'Me already mentally winning the debate in the shower.', footer: 'Mars ruled behaviour' },
    { tag: 'ARIES · CARDINAL', emoji: '🏃', setup: 'Alarm rings once at 7:00 AM.', punchline: 'Somehow either conquering the universe by 7:15 or asleep till noon.', footer: 'Zero middle gear' },
    { tag: 'ARIES · VIBE', emoji: '🎯', setup: 'When someone says "take your time."', punchline: 'Great, I finished it yesterday and now I’m bored.', footer: 'Main-character pace' },
  ],
  taurus: [
    { tag: 'TAURUS · VENUS', emoji: '🛋️', setup: 'Plans cancelled at the last minute.', punchline: 'Me trying not to smile too loudly while putting my pajamas back on.', footer: 'Inner peace restored' },
    { tag: 'TAURUS · EARTH', emoji: '🍰', setup: 'Friend: "Are you hungry?"', punchline: 'I wasn’t — until you mentioned snacks. Now it’s urgent.', footer: 'Venus priorities' },
    { tag: 'TAURUS · FIXED', emoji: '🪨', setup: 'Someone trying to rush my decision.', punchline: 'The faster you push, the slower I blink.', footer: 'Unbothered luxury' },
    { tag: 'TAURUS · MOOD', emoji: '☕', setup: 'Budget spreadsheet says "save money."', punchline: 'Me: "One little treat keeps morale high for the whole team (just me)."', footer: 'Self-care math' },
  ],
  gemini: [
    { tag: 'GEMINI · MERCURY', emoji: '💬', setup: 'Opening a chat to reply "ok."', punchline: '3 voice notes, 2 side quests, and 1 conspiracy theory later…', footer: '42 browser tabs energy' },
    { tag: 'GEMINI · AIR', emoji: '🎭', setup: 'Monday me: "Let’s commit to one clear hobby."', punchline: 'Thursday me: owns supplies for pottery, chess, and coding.', footer: 'Curiosity wins again' },
    { tag: 'GEMINI · MUTABLE', emoji: '📱', setup: 'Me pretending to be calm during small talk.', punchline: 'Internally memorizing everyone’s lore for future reference.', footer: 'Mercury clocked it' },
    { tag: 'GEMINI · VIBE', emoji: '✨', setup: 'Friend: "Pick a vibe for tonight."', punchline: 'Either deep rooftop philosophy or chaotic memes. No in-between.', footer: 'Dual-core brain' },
  ],
  cancer: [
    { tag: 'CANCER · MOON', emoji: '🌙', setup: 'Me: "I’m totally over that text from 2021."', punchline: 'Moon shifts 2 degrees: suddenly writing a mental memoir.', footer: 'Soft shell, sharp memory' },
    { tag: 'CANCER · WATER', emoji: '🏠', setup: 'Checking if my favorite people ate today.', punchline: 'Also forgetting I haven’t drank water since morning.', footer: 'Caretaker mode' },
    { tag: 'CANCER · CARDINAL', emoji: '🫧', setup: 'Pretending I didn’t notice the 1% shift in their tone.', punchline: 'Already quietly re-evaluating the entire friendship.', footer: 'Radar: 100% online' },
    { tag: 'CANCER · MOOD', emoji: '🍵', setup: 'Step 1: Feel everything deeply.', punchline: 'Step 2: Put on a cozy playlist and pretend I’m in a movie.', footer: 'Moon-ruled evening' },
  ],
  leo: [
    { tag: 'LEO · SUN', emoji: '☀️', setup: 'Me: "I don’t even care about compliments."', punchline: 'Also me: replaying one nice sentence someone said 3 months ago.', footer: 'Solar-powered heart' },
    { tag: 'LEO · FIRE', emoji: '🎬', setup: 'Entering a room just to grab a glass of water.', punchline: 'Brain plays a full movie soundtrack anyway.', footer: 'Lighting matters' },
    { tag: 'LEO · FIXED', emoji: '👑', setup: 'Being mad at someone for 10 minutes.', punchline: 'Still remembering their favorite snack when I order food.', footer: 'Warmth over pride' },
    { tag: 'LEO · VIBE', emoji: '✨', setup: 'When the group chat forgets to hype the plan.', punchline: 'Fine, I’ll carry the energy AND the playlist.', footer: 'Sun sign duties' },
  ],
  virgo: [
    { tag: 'VIRGO · MERCURY', emoji: '📝', setup: 'Me: "Let’s keep today chill and unplanned."', punchline: '5 minutes later: color-coding the chill day.', footer: 'Organized calm' },
    { tag: 'VIRGO · EARTH', emoji: '🔍', setup: 'Friend sends a 4-page draft.', punchline: 'Me: "Looks great!" (has already spotted 17 typos and a font issue).', footer: 'Love language: editing' },
    { tag: 'VIRGO · MUTABLE', emoji: '🧠', setup: 'Doctor: "Try to relax your mind."', punchline: 'Me: "Cool, I’ll optimize my sleep schedule and make a checklist for relaxing."', footer: 'Precision brain' },
    { tag: 'VIRGO · MOOD', emoji: '🌿', setup: 'Someone: "It’s fine if it’s messy."', punchline: 'My eye twitching quietly in the corner.', footer: 'Quiet perfectionist' },
  ],
  libra: [
    { tag: 'LIBRA · VENUS', emoji: '⚖️', setup: 'Waiter: "Ready to order?"', punchline: 'Me scanning both sides like it’s a Supreme Court ruling.', footer: 'Aesthetic over speed' },
    { tag: 'LIBRA · AIR', emoji: '🕊️', setup: 'Trying to stay neutral in group chat drama.', punchline: 'Sending "omg I totally get both sides 😭" to both people.', footer: 'Diplomacy expert' },
    { tag: 'LIBRA · CARDINAL', emoji: '🪞', setup: 'Texting "no worries at all!"', punchline: 'Actually spent 9 minutes choosing between one exclamation mark or a period.', footer: 'Harmony math' },
    { tag: 'LIBRA · VIBE', emoji: '🎀', setup: 'Buying a notebook purely because the cover matched my desk.', punchline: 'Too pretty to ever write inside it.', footer: 'Venus approved' },
  ],
  scorpio: [
    { tag: 'SCORPIO · MARS', emoji: '🦂', setup: 'Someone lies about something tiny.', punchline: 'Me smiling politely while mentally opening the archive.', footer: 'Memory: permanent' },
    { tag: 'SCORPIO · WATER', emoji: '🕵️', setup: 'Friend: "You barely talk in group settings."', punchline: 'True. I’m collecting data for my real friends only.', footer: 'Selective trust' },
    { tag: 'SCORPIO · FIXED', emoji: '🌑', setup: 'Saying "it’s fine, I’m unbothered."', punchline: 'Actually deep in my quiet transformation arc.', footer: 'All or nothing' },
    { tag: 'SCORPIO · MOOD', emoji: '🔮', setup: 'When someone asks "How did you know that?"', punchline: 'It’s called vibes and paying attention.', footer: 'No explanations given' },
  ],
  sagittarius: [
    { tag: 'SAGITTARIUS · JUPITER', emoji: '🏹', setup: 'Me: "I need to save money and stay home this month."', punchline: 'Also me 6 hours later: browsing flight deals for a place I can’t pronounce.', footer: 'Freedom first' },
    { tag: 'SAGITTARIUS · FIRE', emoji: '🎒', setup: 'Friend: "Give me an honest opinion."', punchline: 'Me delivering a TED Talk they weren’t emotionally prepared for.', footer: 'Zero filter, big heart' },
    { tag: 'SAGITTARIUS · MUTABLE', emoji: '🗺️', setup: 'Saying "let’s keep it casual."', punchline: 'Turning a coffee run into a 3-hour philosophy podcast.', footer: 'Jupiter expansion' },
    { tag: 'SAGITTARIUS · VIBE', emoji: '😄', setup: 'Stress hits the group chat.', punchline: 'Me dropping one wildly timed joke so nobody panics.', footer: 'Coping via humour' },
  ],
  capricorn: [
    { tag: 'CAPRICORN · SATURN', emoji: '⛰️', setup: 'Me: "I’m taking the weekend off."', punchline: 'Saturday morning: casually fixing my 5-year roadmap.', footer: 'CEO of resting later' },
    { tag: 'CAPRICORN · EARTH', emoji: '📊', setup: 'Friend: "Just wing it!"', punchline: 'Me laughing politely while checking the contingency spreadsheet.', footer: 'Saturn discipline' },
    { tag: 'CAPRICORN · CARDINAL', emoji: '🧱', setup: 'Showing affection by solving their logistics.', punchline: '"Text me when you reach home" = pure romance.', footer: 'Dry humour, deep loyalty' },
    { tag: 'CAPRICORN · MOOD', emoji: '⏳', setup: 'Everyone panicking about a deadline.', punchline: 'Me already done, silently sipping tea.', footer: 'Built for the long game' },
  ],
  aquarius: [
    { tag: 'AQUARIUS · SATURN', emoji: '🛸', setup: 'Me: "I’m super social today."', punchline: 'Disappears for 3 business days to think about space and society.', footer: 'Friendly alien energy' },
    { tag: 'AQUARIUS · AIR', emoji: '💡', setup: 'Everyone following the obvious trend.', punchline: 'Me instantly losing interest the second it went mainstream.', footer: 'Plot twist thinker' },
    { tag: 'AQUARIUS · FIXED', emoji: '📡', setup: 'Replying in my head with full passion.', punchline: 'Forgetting to actually hit send until next Tuesday.', footer: 'Wi-Fi heart, airplane mode' },
    { tag: 'AQUARIUS · VIBE', emoji: '🌌', setup: 'Friend venting about feelings.', punchline: 'Me offering a surprisingly wise blueprint and zero small talk.', footer: 'Cool exterior, real loyalty' },
  ],
  pisces: [
    { tag: 'PISCES · JUPITER', emoji: '🐟', setup: 'Starting a simple 10-minute task.', punchline: 'Accidentally daydreamed an entire trilogy with soundtrack credits.', footer: 'Imagination: unlimited' },
    { tag: 'PISCES · WATER', emoji: '🎧', setup: 'Me: "I’m going to bed early tonight."', punchline: '2:14 AM: listening to sad rain songs about a scenario that never happened.', footer: 'Main-character nostalgia' },
    { tag: 'PISCES · MUTABLE', emoji: '🎨', setup: 'Absorbing the whole room’s mood in 0.4 seconds.', punchline: 'Forgetting which emotions were actually mine.', footer: 'Empath tax' },
    { tag: 'PISCES · MOOD', emoji: '🌊', setup: 'Friend: "Are you listening?"', punchline: 'Yes — to you AND three imaginary futures simultaneously.', footer: 'Intuition online' },
  ],
};

const COMPAT_MEMES: Record<CompatMemeCategory, readonly Omit<OriginalMemeTemplate, 'id' | 'palette'>[]> = {
  love: [
    { tag: 'LOVE CHECK', emoji: '💘', setup: 'Texting "let’s just act normal tonight."', punchline: 'Both checking read receipts every 12 seconds anyway.', footer: 'Chemistry > chill' },
    { tag: 'COUPLE VIBE', emoji: '🫶', setup: 'One wants deep talks at 1 AM.', punchline: 'The other fell asleep 30 seconds into the movie intro.', footer: 'Opposites attract' },
    { tag: 'DATING REALITY', emoji: '📱', setup: '"What do you want to eat?"', punchline: '45 minutes of "anything works" before picking the usual spot.', footer: 'Shared love language' },
  ],
  marriage: [
    { tag: 'MARRIAGE ARC', emoji: '💍', setup: 'Before marriage: "We’ll talk calmly about everything."', punchline: 'After marriage: silently debating the thermostat settings.', footer: 'Long-term teamwork' },
    { tag: 'PARTNERSHIP', emoji: '🏡', setup: 'One plans the trip with a 12-tab spreadsheet.', punchline: 'The other just asks "so are we packing snacks?"', footer: 'Balanced chaos' },
    { tag: 'FOREVER VIBE', emoji: '☕', setup: 'Romance level unlocked:', punchline: 'Making two cups of tea without even asking first.', footer: 'Everyday loyalty' },
  ],
  work: [
    { tag: 'WORK SYNC', emoji: '💼', setup: '"Let’s hop on a quick 5-minute call."', punchline: 'Somehow turns into a 48-minute strategy summit.', footer: 'Meeting survived' },
    { tag: 'CO-FOUNDER ENERGY', emoji: '🚀', setup: 'One person: "Big vision, ship it Friday!"', punchline: 'Other person: "Please let me read the terms first."', footer: 'Healthy tension' },
    { tag: 'TEAM VIBE', emoji: '📊', setup: 'Sending "per my last email" politely.', punchline: 'Translating frustration into calm corporate poetry.', footer: 'Mercury in overtime' },
  ],
  friendship: [
    { tag: 'BESTIE SYNC', emoji: '🤝', setup: 'Not talking for 3 weeks straight.', punchline: 'Picking up mid-sentence like zero time passed.', footer: 'Low-maintenance gold' },
    { tag: 'FRIEND GROUP', emoji: '😂', setup: 'One glance across the room.', punchline: 'Both immediately know the exact same joke without speaking.', footer: 'Shared braincell' },
    { tag: 'WEEKEND PLAN', emoji: '🧋', setup: '"Let’s leave by 6 PM sharp."', punchline: 'Actually ready at 7:40 PM with iced coffee in hand.', footer: 'Worth the wait' },
  ],
  family: [
    { tag: 'FAMILY CHAT', emoji: '🏠', setup: 'Saying "I’m heading out now."', punchline: 'Receiving 4 reminders about traffic, jackets, and eating well.', footer: 'Care in disguise' },
    { tag: 'SIBLING VIBE', emoji: '🙃', setup: 'Arguing over who left the charger in the living room.', punchline: 'Defending each other immediately against anyone else.', footer: 'Ride or die' },
    { tag: 'HOME ENERGY', emoji: '🍽️', setup: '"I’m not hungry, thanks."', punchline: 'Plate quietly arrives anyway within 90 seconds.', footer: 'Unconditional love' },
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

export function getOriginalDailyMeme(
  signId: string,
  dateIso: string,
  offset = 0
): OriginalMemeTemplate {
  const key = signId.trim().toLowerCase();
  const list = SIGN_MEMES[key] ?? SIGN_MEMES.aries;
  const idx = (deterministicIndex(`${key}:${dateIso}`, list.length) + Math.max(0, offset)) % list.length;
  const base = list[idx];
  return {
    id: `${key}:${dateIso}:${idx}`,
    palette: PALETTES[idx % PALETTES.length],
    ...base,
  };
}

export function getOriginalCompatMeme(
  category: CompatMemeCategory,
  pairKey: string,
  offset = 0
): OriginalMemeTemplate {
  const list = COMPAT_MEMES[category] ?? COMPAT_MEMES.love;
  const idx = (deterministicIndex(`${category}:${pairKey}`, list.length) + Math.max(0, offset)) % list.length;
  const base = list[idx];
  return {
    id: `compat:${category}:${idx}`,
    palette: PALETTES[(idx + 2) % PALETTES.length],
    ...base,
  };
}
