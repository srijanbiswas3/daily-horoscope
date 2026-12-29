import type { VargaChartId } from './divisionalCharts';

export interface HouseMeaningMeta {
  houseNumber: number;
  title: string;
  sanskrit: string;
  shortDomain: string;
  summary: string;
}

export interface SignInfoMeta {
  name: string;
  ruler: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  modality: 'Cardinal' | 'Fixed' | 'Mutable';
  flavor: string;
}

export type PlanetDignity = 'Exalted' | 'Own Sign' | 'Debilitated' | null;

export interface PlanetDetailInterpretation {
  rawCode: string;
  code: string;
  name: string;
  sanskrit: string;
  retrograde: boolean;
  dignity: PlanetDignity;
  coreTheme: string;
  inHouseMeaning: string;
  inSignMeaning: string;
}

export interface ConjunctionInsight {
  codes: [string, string];
  title: string;
  meaning: string;
}

export interface HouseInterpretation {
  houseNumber: number;
  houseTitle: string;
  houseSanskrit: string;
  houseDomain: string;
  houseSummary: string;
  sign: string;
  signRuler: string;
  signElement: string;
  signModality: string;
  signFlavor: string;
  chartId: VargaChartId;
  chartLensNote: string;
  planets: PlanetDetailInterpretation[];
  conjunctions: ConjunctionInsight[];
  emptyNote: string | null;
  attributionNote: string;
}

export const HOUSE_MEANINGS: Record<number, HouseMeaningMeta> = {
  1: {
    houseNumber: 1,
    title: 'Self & Personality',
    sanskrit: 'Tanu Bhava',
    shortDomain: 'Identity & Approach',
    summary:
      'Governs your outer personality, vitality, first impressions, instincts, and how you naturally step into new situations.',
  },
  2: {
    houseNumber: 2,
    title: 'Wealth & Speech',
    sanskrit: 'Dhana Bhava',
    shortDomain: 'Resources & Voice',
    summary:
      'Covers personal finances, savings, values, family roots, food habits, and the tone of your everyday speech.',
  },
  3: {
    houseNumber: 3,
    title: 'Courage & Skills',
    sanskrit: 'Sahaja Bhava',
    shortDomain: 'Effort & Communication',
    summary:
      'Represents initiative, self-expression, writing, short trips, hobbies, siblings, and everyday problem-solving.',
  },
  4: {
    houseNumber: 4,
    title: 'Home & Peace',
    sanskrit: 'Sukha Bhava',
    shortDomain: 'Roots & Comfort',
    summary:
      'Rules emotional security, home life, mother figure, property, vehicles, and your inner sense of peace.',
  },
  5: {
    houseNumber: 5,
    title: 'Creativity & Joy',
    sanskrit: 'Putra Bhava',
    shortDomain: 'Expression & Learning',
    summary:
      'Reflects creativity, romance, intellect, education, children, playfulness, and what excites your mind.',
  },
  6: {
    houseNumber: 6,
    title: 'Routine & Health',
    sanskrit: 'Ari Bhava',
    shortDomain: 'Service & Discipline',
    summary:
      'Focuses on daily habits, work ethics, wellness routines, overcoming obstacles, pets, and practical resilience.',
  },
  7: {
    houseNumber: 7,
    title: 'Partnerships & Marriage',
    sanskrit: 'Yuvati Bhava',
    shortDomain: 'Bonds & Mirror',
    summary:
      'Governs committed relationships, marriage, business partners, one-on-one agreements, and what you seek in others.',
  },
  8: {
    houseNumber: 8,
    title: 'Transformation & Depth',
    sanskrit: 'Randhra Bhava',
    shortDomain: 'Change & Research',
    summary:
      'Deals with deep emotional change, shared finances, inheritance, research, intuition, and life’s turning points.',
  },
  9: {
    houseNumber: 9,
    title: 'Wisdom & Fortune',
    sanskrit: 'Dharma Bhava',
    shortDomain: 'Beliefs & Growth',
    summary:
      'Covers higher learning, mentors, philosophy, ethics, long-distance travel, purpose, and broader life perspective.',
  },
  10: {
    houseNumber: 10,
    title: 'Career & Status',
    sanskrit: 'Karma Bhava',
    shortDomain: 'Vocation & Reputation',
    summary:
      'Governs career direction, public reputation, leadership, responsibilities, achievements, and contribution to society.',
  },
  11: {
    houseNumber: 11,
    title: 'Gains & Community',
    sanskrit: 'Labha Bhava',
    shortDomain: 'Networks & Goals',
    summary:
      'Represents friendships, social circles, long-term aspirations, income from work, and collective wins.',
  },
  12: {
    houseNumber: 12,
    title: 'Rest & Liberation',
    sanskrit: 'Vyaya Bhava',
    shortDomain: 'Solitude & Closure',
    summary:
      'Covers rest, sleep, imagination, spirituality, foreign lands, letting go, and behind-the-scenes reflection.',
  },
};

export const SIGN_INFO: Record<string, SignInfoMeta> = {
  Aries: { name: 'Aries', ruler: 'Mars', element: 'Fire', modality: 'Cardinal', flavor: 'bold, direct, and action-first' },
  Taurus: { name: 'Taurus', ruler: 'Venus', element: 'Earth', modality: 'Fixed', flavor: 'steady, practical, and comfort-loving' },
  Gemini: { name: 'Gemini', ruler: 'Mercury', element: 'Air', modality: 'Mutable', flavor: 'curious, verbal, and adaptable' },
  Cancer: { name: 'Cancer', ruler: 'Moon', element: 'Water', modality: 'Cardinal', flavor: 'nurturing, intuitive, and protective' },
  Leo: { name: 'Leo', ruler: 'Sun', element: 'Fire', modality: 'Fixed', flavor: 'warm, expressive, and leadership-driven' },
  Virgo: { name: 'Virgo', ruler: 'Mercury', element: 'Earth', modality: 'Mutable', flavor: 'analytical, detail-focused, and helpful' },
  Libra: { name: 'Libra', ruler: 'Venus', element: 'Air', modality: 'Cardinal', flavor: 'balanced, diplomatic, and harmony-seeking' },
  Scorpio: { name: 'Scorpio', ruler: 'Mars', element: 'Water', modality: 'Fixed', flavor: 'intense, private, and deeply observant' },
  Sagittarius: { name: 'Sagittarius', ruler: 'Jupiter', element: 'Fire', modality: 'Mutable', flavor: 'optimistic, philosophical, and adventurous' },
  Capricorn: { name: 'Capricorn', ruler: 'Saturn', element: 'Earth', modality: 'Cardinal', flavor: 'disciplined, structured, and goal-oriented' },
  Aquarius: { name: 'Aquarius', ruler: 'Saturn', element: 'Air', modality: 'Fixed', flavor: 'independent, inventive, and community-minded' },
  Pisces: { name: 'Pisces', ruler: 'Jupiter', element: 'Water', modality: 'Mutable', flavor: 'compassionate, imaginative, and reflective' },
};

interface PlanetMeta {
  code: string;
  name: string;
  sanskrit: string;
  coreTheme: string;
  exalted?: string;
  debilitated?: string;
  ownSigns?: string[];
}

const PLANET_META: Record<string, PlanetMeta> = {
  Su: {
    code: 'Su',
    name: 'Sun',
    sanskrit: 'Surya',
    coreTheme: 'vitality, confidence, purpose, and authority',
    exalted: 'Aries',
    debilitated: 'Libra',
    ownSigns: ['Leo'],
  },
  Mo: {
    code: 'Mo',
    name: 'Moon',
    sanskrit: 'Chandra',
    coreTheme: 'mind, emotions, comfort, and intuition',
    exalted: 'Taurus',
    debilitated: 'Scorpio',
    ownSigns: ['Cancer'],
  },
  Ma: {
    code: 'Ma',
    name: 'Mars',
    sanskrit: 'Mangal',
    coreTheme: 'drive, courage, energy, and assertiveness',
    exalted: 'Capricorn',
    debilitated: 'Cancer',
    ownSigns: ['Aries', 'Scorpio'],
  },
  Me: {
    code: 'Me',
    name: 'Mercury',
    sanskrit: 'Budha',
    coreTheme: 'intellect, speech, learning, and analytical skill',
    exalted: 'Virgo',
    debilitated: 'Pisces',
    ownSigns: ['Gemini', 'Virgo'],
  },
  Ju: {
    code: 'Ju',
    name: 'Jupiter',
    sanskrit: 'Guru',
    coreTheme: 'wisdom, growth, ethics, and mentorship',
    exalted: 'Cancer',
    debilitated: 'Capricorn',
    ownSigns: ['Sagittarius', 'Pisces'],
  },
  Ve: {
    code: 'Ve',
    name: 'Venus',
    sanskrit: 'Shukra',
    coreTheme: 'love, harmony, aesthetics, and pleasure',
    exalted: 'Pisces',
    debilitated: 'Virgo',
    ownSigns: ['Taurus', 'Libra'],
  },
  Sa: {
    code: 'Sa',
    name: 'Saturn',
    sanskrit: 'Shani',
    coreTheme: 'discipline, patience, structure, and karma',
    exalted: 'Libra',
    debilitated: 'Aries',
    ownSigns: ['Capricorn', 'Aquarius'],
  },
  Ra: {
    code: 'Ra',
    name: 'Rahu',
    sanskrit: 'North Node',
    coreTheme: 'ambition, curiosity, unconventional paths, and craving growth',
  },
  Ke: {
    code: 'Ke',
    name: 'Ketu',
    sanskrit: 'South Node',
    coreTheme: 'detachment, past mastery, intuition, and inner focus',
  },
  Lg: {
    code: 'Lg',
    name: 'Ascendant',
    sanskrit: 'Lagna',
    coreTheme: 'rising sign anchoring your chart houses and life lens',
  },
};

const PLANET_IN_HOUSE: Record<string, Record<number, string>> = {
  Su: {
    1: 'Gives strong self-presence, pride in personal identity, and natural leadership energy.',
    2: 'Links self-worth to financial independence, clear speech, and family responsibility.',
    3: 'Fuels bold communication, initiative, and a competitive spark in everyday efforts.',
    4: 'Centers confidence around home, inner stability, and building a respected foundation.',
    5: 'Shines through creativity, self-expression, mentoring, and heartfelt confidence.',
    6: 'Brings determination to solve problems, lead routines, and stay resilient under pressure.',
    7: 'Highlights partnerships as a mirror for growth; mutual respect keeps bonds strong.',
    8: 'Draws vitality toward research, psychological depth, and handling major transitions.',
    9: 'Encourages idealism, ethics, higher learning, and a strong personal worldview.',
    10: 'A classic powerhouse placement for career visibility, ambition, and public respect.',
    11: 'Shines in networks, leadership within groups, and achieving ambitious long-term goals.',
    12: 'Values quiet recharge, behind-the-scenes creativity, and spiritual self-reflection.',
  },
  Mo: {
    1: 'Makes feelings visible on the surface—empathetic, adaptable, and tuned to surroundings.',
    2: 'Connects emotional comfort to financial security, family warmth, and gentle speech.',
    3: 'Brings an expressive, curious mind that loves conversations, stories, and variety.',
    4: 'Strongly ties happiness to home, family closeness, rest, and a soothing environment.',
    5: 'Colors creativity and romance with warmth, imagination, and emotional sincerity.',
    6: 'Encourages caring routines; mood improves noticeably with balanced sleep and habits.',
    7: 'Seeks emotional closeness, care, and attentive give-and-take in partnerships.',
    8: 'Deepens intuition and emotional sensitivity; privacy helps you process big feelings.',
    9: 'Finds peace in philosophy, travel, teachers, and learning about broader cultures.',
    10: 'Brings emotional investment in career reputation and roles involving people or care.',
    11: 'Thrives with supportive friendships, community projects, and shared emotional goals.',
    12: 'Heightens imagination, vivid dreams, compassion, and a need for quiet solitude.',
  },
  Ma: {
    1: 'Adds boldness, stamina, and directness—you prefer moving forward rather than waiting.',
    2: 'Brings drive to earn resources and blunt, energetic speech (mind quick reactions).',
    3: 'Classic courage placement supporting hands-on skills, debate, sports, and initiative.',
    4: 'Channels strong energy into home projects and protecting loved ones; calm pauses help.',
    5: 'Brings passion to romance, creative risk-taking, and competitive learning.',
    6: 'Strong for tackling obstacles, staying disciplined, and winning through steady effort.',
    7: 'Adds spark and intensity to partnerships; direct communication avoids power struggles.',
    8: 'Fuels fearless research, crisis handling, and transforming intense challenges into strength.',
    9: 'Passionate about personal beliefs, adventure, and defending principles you care about.',
    10: 'Highly driven for career achievement, executive action, and taking charge of goals.',
    11: 'Energizes networking, team initiatives, and chasing ambitious income or life targets.',
    12: 'Directs drive behind the scenes, in foreign environments, or through physical rest outlets.',
  },
  Me: {
    1: 'Gives a quick, witty, observant mind and a youthful, communicative presence.',
    2: 'Sharpens practical finance skills, persuasive speech, and interest in trade or writing.',
    3: 'Very comfortable here—supports writing, media, coding, short trips, and sharp curiosity.',
    4: 'Creates an active mind around home, learning from family, and organizing living spaces.',
    5: 'Loves playful intellect, puzzles, teaching, design, and clever creative expression.',
    6: 'Strong for analysis, organization, troubleshooting details, and smart health planning.',
    7: 'Seeks mentally stimulating partners and values clear, rational conversation in bonds.',
    8: 'Draws intellect to research, psychology, data digging, and understanding hidden patterns.',
    9: 'Enjoys debating big ideas, higher education, publishing, and cross-cultural learning.',
    10: 'Supports careers in communication, strategy, business, tech, teaching, or management.',
    11: 'Thrives in idea-driven communities, friendships, collaborative ventures, and smart gains.',
    12: 'Blends logic with imagination—great for reflective writing, research, and quiet thinking.',
  },
  Ju: {
    1: 'Brings optimism, goodwill, wisdom-seeking, and a naturally encouraging presence.',
    2: 'Supports thoughtful finances, generous values, and respected, measured speech.',
    3: 'Expands communication with fairness, teaching ability, and encouraging siblings/peers.',
    4: 'Favors inner peace, gratitude, welcoming homes, and philosophical emotional grounding.',
    5: 'Classic placement for learning, mentorship, creative wisdom, and joyful optimism.',
    6: 'Helps resolve difficulties constructively through ethics, service, and steady guidance.',
    7: 'Attracts supportive, growth-oriented partnerships grounded in shared values and trust.',
    8: 'Brings interest in deep wisdom, ethics, shared resources, and resilient recovery.',
    9: 'Right at home—strongly supports higher learning, dharma, mentors, travel, and faith.',
    10: 'Links career with guidance, integrity, education, leadership, or advisory respect.',
    11: 'Broadens supportive networks, wise friendships, and steady progress toward big goals.',
    12: 'Deepens spiritual reflection, charity, foreign connections, and inner contentment.',
  },
  Ve: {
    1: 'Adds charm, warmth, aesthetic taste, and a preference for harmony in self-expression.',
    2: 'Values beauty, comfort, sweet speech, and enjoying the rewards of careful finances.',
    3: 'Brings artistic flair to writing, design, music, and friendly everyday communication.',
    4: 'Loves creating a cozy, attractive, peaceful home filled with comfort and warmth.',
    5: 'Enhances romance, artistic creativity, enjoyment of life, and refined taste.',
    6: 'Seeks harmony in daily routines and workplaces; gentle self-care keeps balance strong.',
    7: 'Very natural here—highlights affection, diplomacy, partnership grace, and beauty in bonds.',
    8: 'Draws depth into intimacy, shared assets, art with emotion, and loyal transformation.',
    9: 'Loves cultural travel, philosophy, inspiring art, and appreciating diverse beauty.',
    10: 'Supports creative, diplomatic, client-facing, luxury, or people-centered career paths.',
    11: 'Thrives socially—warm friendships, creative communities, and enjoyable group pursuits.',
    12: 'Enriches imagination, romance in solitude, artistic dreams, and restful retreats.',
  },
  Sa: {
    1: 'Builds maturity, self-reliance, and patience—confidence often deepens steadily with time.',
    2: 'Encourages careful saving, disciplined spending, and thoughtful, measured words.',
    3: 'Rewards persistent effort, structured skill-building, and dependable follow-through.',
    4: 'Creates a strong sense of duty toward home and family; stability comes through patience.',
    5: 'Takes creativity, love, and learning seriously, favoring lasting quality over quick thrills.',
    6: 'Classically strong for endurance, work discipline, long-term routines, and steady mastery.',
    7: 'Values commitment, reliability, and maturity in partnerships that endure the long run.',
    8: 'Teaches resilience through major changes, structured research, and disciplined shared plans.',
    9: 'Grounds beliefs in lived experience, ethics, patience, and practical philosophy.',
    10: 'A strong long-game career placement rewarding persistence, structure, and earned authority.',
    11: 'Builds loyal, long-lasting friendships and steady gains achieved through consistent effort.',
    12: 'Encourages quiet discipline, solitude, reflection, and letting go of unnecessary burdens.',
  },
  Ra: {
    1: 'Amplifies ambition, uniqueness, and a desire to stand out and reinvent your path.',
    2: 'Creates strong curiosity around unconventional income, modern speech, and material goals.',
    3: 'Drives bold self-expression, media savvy, risk-taking, and constant skill experimentation.',
    4: 'Stirs restlessness around home or roots, often pushing toward modern or distant living.',
    5: 'Energizes unconventional creativity, modern media, curiosity, and bold romantic flair.',
    6: 'Boosts competitive edge for solving tough problems and navigating modern work challenges.',
    7: 'Draws you to unusual, cross-cultural, or exciting partnerships that expand your horizon.',
    8: 'Intensifies curiosity about mysteries, research, psychology, and sudden breakthroughs.',
    9: 'Questions tradition in favor of independent beliefs, global travel, and fresh learning.',
    10: 'Strong ambition for career reach, innovation, public visibility, and breaking norms.',
    11: 'Amplifies big social goals, wide networks, and unconventional opportunities for gains.',
    12: 'Pulls attention toward foreign lands, imagination, late-night focus, and inner exploration.',
  },
  Ke: {
    1: 'Brings quiet depth, intuition, and an inner pull to stay authentic rather than perform.',
    2: 'Creates detachment from flashy possessions; values simplicity and sincere speech.',
    3: 'Supports focused, instinctive skills and direct communication without fluff.',
    4: 'Turns attention inward—deeply valuing emotional quiet and spiritual peace at home.',
    5: 'Brings instinctive insight, unconventional creativity, and selective emotional taste.',
    6: 'Aids sharp discernment in routines and solving complex problems behind the scenes.',
    7: 'Seeks soulful, authentic partnerships rather than surface-level social expectations.',
    8: 'Strong for deep intuition, research, psychology, and embracing profound inner change.',
    9: 'Naturally leans toward quiet wisdom, spiritual questioning, and independent meaning.',
    10: 'Prefers purposeful, skill-led work over chasing applause or rigid status games.',
    11: 'Keeps social circles selective—quality and sincerity matter far more than crowd size.',
    12: 'Deepens reflection, meditation, imagination, and comfort with restorative solitude.',
  },
  Lg: {
    1: 'Marks your Ascendant (Lagna), setting the starting house and rising sign lens for the whole chart.',
  },
};

const CONJUNCTION_TABLE: Record<string, { title: string; meaning: string }> = {
  'Ju+Me': {
    title: 'Guru–Budha Blend',
    meaning:
      'Wisdom meets sharp intellect—classic for teaching, writing, strategy, counseling, and turning big ideas into clear words.',
  },
  'Me+Su': {
    title: 'Budhaditya Yoga',
    meaning:
      'Intellect illuminated by confidence—supports analytical thinking, articulation, leadership in ideas, and learning fast.',
  },
  'Ju+Mo': {
    title: 'Gajakesari Blend',
    meaning:
      'Optimism paired with emotional warmth—traditionally linked to empathy, goodwill, supportive judgment, and resilience.',
  },
  'Ju+Su': {
    title: 'Surya–Guru Blend',
    meaning:
      'Purpose aligned with ethics—highlights principled leadership, mentorship, integrity, and respected judgment.',
  },
  'Me+Ve': {
    title: 'Lakshmi–Narayana Blend',
    meaning:
      'Creativity meets articulation—great for design, storytelling, diplomacy, aesthetics, and persuasive charm.',
  },
  'Ma+Mo': {
    title: 'Chandra–Mangal Blend',
    meaning:
      'Emotion fueled by drive—gives passionate motivation and initiative; mindful pauses help keep reactions balanced.',
  },
  'Ju+Ve': {
    title: 'Guru–Shukra Blend',
    meaning:
      'Both traditional benefics together—favors values, generosity, artistic appreciation, teaching, and harmonious taste.',
  },
  'Ju+Sa': {
    title: 'Guru–Shani Blend',
    meaning:
      'Expansion balanced by realism—supports structured wisdom, patience, fair leadership, and durable long-term building.',
  },
  'Me+Sa': {
    title: 'Budha–Shani Blend',
    meaning:
      'Focused, methodical thinking—excellent for engineering, research, planning, editing, and disciplined communication.',
  },
  'Ma+Sa': {
    title: 'Mangal–Shani Blend',
    meaning:
      'Drive meets restraint—creates intense endurance when channeled into steady, patient goals rather than rushed frustration.',
  },
  'Ma+Su': {
    title: 'Surya–Mangal Blend',
    meaning:
      'High vitality and decisiveness—supports bold action, courage, and athletic or executive energy with mindful pacing.',
  },
  'Su+Ve': {
    title: 'Surya–Shukra Blend',
    meaning:
      'Confidence meets charm—highlights personal warmth, creative expression, hospitality, and aesthetic pride.',
  },
  'Sa+Su': {
    title: 'Surya–Shani Blend',
    meaning:
      'Authority tested by discipline—cultivates humility, resilience, and earned respect through steady responsibility.',
  },
  'Mo+Sa': {
    title: 'Chandra–Shani Blend',
    meaning:
      'Emotional seriousness and depth—builds quiet endurance and realism; regular rest and warmth ease heaviness.',
  },
  'Sa+Ve': {
    title: 'Shukra–Shani Blend',
    meaning:
      'Loyalty and lasting taste—favors committed bonds, timeless aesthetics, and steady craftsmanship over passing trends.',
  },
  'Ma+Ve': {
    title: 'Mangal–Shukra Blend',
    meaning:
      'Passion meets affection—adds magnetic energy to creativity, romance, and energetic self-expression.',
  },
  'Ma+Me': {
    title: 'Mangal–Budha Blend',
    meaning:
      'Quick, incisive mind—strong for debate, coding, problem-solving, and decisive speech (keep tone gentle when heated).',
  },
  'Me+Mo': {
    title: 'Chandra–Budha Blend',
    meaning:
      'Empathy meets quick thinking—supports storytelling, intuitive communication, and picking up subtle cues.',
  },
  'Mo+Ve': {
    title: 'Chandra–Shukra Blend',
    meaning:
      'Warmth, grace, and imagination—highlights comfort, hospitality, artistic sensitivity, and affectionate care.',
  },
  'Ju+Ma': {
    title: 'Guru–Mangal Blend',
    meaning:
      'Action guided by principles—strong for purposeful leadership, coaching, advocacy, and constructive determination.',
  },
  'Ju+Ra': {
    title: 'Guru–Rahu Blend',
    meaning:
      'Unconventional curiosity meets wisdom—encourages questioning old norms; staying grounded in integrity keeps choices clear.',
  },
  'Mo+Ra': {
    title: 'Chandra–Rahu Blend',
    meaning:
      'Vivid imagination and intense curiosity—grounding routines and calm reflection steady mental overactivity.',
  },
  'Ra+Su': {
    title: 'Surya–Rahu Blend',
    meaning:
      'Strong ambition and desire for originality—works best when guided by self-awareness rather than chasing external validation.',
  },
  'Ma+Ra': {
    title: 'Mangal–Rahu Blend',
    meaning:
      'Bold, relentless drive—powerful for pioneering effort when paired with patience and thoughtful boundaries.',
  },
  'Ra+Sa': {
    title: 'Shani–Rahu Blend',
    meaning:
      'Unconventional persistence—rewards breaking outdated limits through patient, structured hard work.',
  },
  'Ra+Ve': {
    title: 'Shukra–Rahu Blend',
    meaning:
      'Modern flair and heightened aesthetic desire—loves originality in art and relationships; clarity keeps expectations real.',
  },
  'Me+Ra': {
    title: 'Budha–Rahu Blend',
    meaning:
      'Inventive, outside-the-box intellect—suited for tech, media, strategy, and spotting modern patterns early.',
  },
  'Ju+Ke': {
    title: 'Guru–Ketu Blend',
    meaning:
      'Deep spiritual insight and inner philosophy—favors mentorship, reflection, research, and quiet wisdom.',
  },
  'Ke+Mo': {
    title: 'Chandra–Ketu Blend',
    meaning:
      'Heightened intuition and sensitivity—peaceful solitude and journaling help turn deep feelings into clarity.',
  },
  'Ke+Ma': {
    title: 'Mangal–Ketu Blend',
    meaning:
      'Sharp, focused instinct—effective in technical or precision work when paired with calm emotional pacing.',
  },
  'Ke+Ve': {
    title: 'Shukra–Ketu Blend',
    meaning:
      'Values soulful depth over surface glitter—drawn to meaningful art, quiet devotion, and sincere affection.',
  },
  'Ke+Me': {
    title: 'Budha–Ketu Blend',
    meaning:
      'Intuitive, penetrating analysis—great for research, debugging, writing with depth, and spotting hidden causes.',
  },
  'Ke+Sa': {
    title: 'Shani–Ketu Blend',
    meaning:
      'Quiet self-discipline and detachment—favors patient mastery, spiritual study, and minimalist focus.',
  },
  'Ke+Su': {
    title: 'Surya–Ketu Blend',
    meaning:
      'Inner-directed purpose—prefers meaningful contribution over loud praise or rigid ego battles.',
  },
};

const CHART_LENS_NOTES: Record<VargaChartId, string> = {
  D1: 'Core natal chart (Rashi): overall life themes and everyday expression.',
  D4: 'D4 Chaturthamsa lens: home, property, assets, and inner peace of mind.',
  D7: 'D7 Saptamsa lens: creativity, children, and long-term legacy.',
  D9: 'D9 Navamsa lens: marriage, partnerships, dharma, and deeper inner strength.',
  D10: 'D10 Dashamsa lens: career, reputation, authority, and public contribution.',
  D12: 'D12 Dwadashamsa lens: parents, lineage, ancestry, and family roots.',
};

function getDignity(code: string, sign: string): PlanetDignity {
  const meta = PLANET_META[code];
  if (!meta) return null;
  if (meta.exalted === sign) return 'Exalted';
  if (meta.debilitated === sign) return 'Debilitated';
  if (meta.ownSigns?.includes(sign)) return 'Own Sign';
  return null;
}

export function getHouseInterpretation(params: {
  houseNumber: number;
  sign: string;
  planets: string[];
  chartId?: VargaChartId;
  system?: 'vedic' | 'western';
}): HouseInterpretation {
  const houseNumber = Math.min(12, Math.max(1, Math.trunc(params.houseNumber)));
  const houseMeta = HOUSE_MEANINGS[houseNumber];
  const signMeta = SIGN_INFO[params.sign] ?? SIGN_INFO.Aries;
  const chartId: VargaChartId = params.chartId ?? 'D1';
  const system = params.system ?? 'vedic';

  const parsedPlanets: PlanetDetailInterpretation[] = [];
  const planetCodes: string[] = [];

  for (const raw of params.planets) {
    const retrograde = raw.includes('(R)');
    const code = raw.replace('(R)', '').trim();
    const meta = PLANET_META[code];
    if (!meta) continue;
    if (code !== 'Lg') planetCodes.push(code);

    const dignity = getDignity(code, signMeta.name);
    const inHouseMeaning =
      PLANET_IN_HOUSE[code]?.[houseNumber] ??
      `Focuses ${meta.coreTheme} on ${houseMeta.title.toLowerCase()}.`;

    const dignityClause =
      dignity === 'Exalted'
        ? ' (traditionally Exalted here, amplifying its best qualities)'
        : dignity === 'Own Sign'
          ? ' (in its Own Sign, feeling steady and natural)'
          : dignity === 'Debilitated'
            ? ' (traditionally Debilitated here, inviting patience and conscious effort)'
            : '';

    const inSignMeaning =
      code === 'Lg'
        ? `Your rising sign expresses itself in a ${signMeta.flavor} way.`
        : `In ${signMeta.name} (${signMeta.element} · ${signMeta.modality}), ${meta.name} works in a ${signMeta.flavor} style${dignityClause}.`;

    parsedPlanets.push({
      rawCode: raw,
      code,
      name: meta.name,
      sanskrit: meta.sanskrit,
      retrograde,
      dignity,
      coreTheme: meta.coreTheme,
      inHouseMeaning,
      inSignMeaning,
    });
  }

  // Detect unique 2-planet conjunctions sharing this house.
  const uniqueCodes = Array.from(new Set(planetCodes));
  const conjunctions: ConjunctionInsight[] = [];
  for (let i = 0; i < uniqueCodes.length; i += 1) {
    for (let j = i + 1; j < uniqueCodes.length; j += 1) {
      const a = uniqueCodes[i];
      const b = uniqueCodes[j];
      const pairKey = [a, b].sort().join('+');
      const info = CONJUNCTION_TABLE[pairKey];
      if (info) {
        conjunctions.push({
          codes: [a, b],
          title: info.title,
          meaning: info.meaning,
        });
      }
    }
  }

  const nonAscPlanets = parsedPlanets.filter((p) => p.code !== 'Lg');
  const emptyNote =
    nonAscPlanets.length === 0
      ? `No major planet sits directly in House ${houseNumber}. In traditional astrology, an empty house is never "missing"—it simply means ${houseMeta.title.toLowerCase()} is guided by its sign ruler, ${signMeta.ruler}, and wherever ${signMeta.ruler} sits in your chart.`
      : null;

  return {
    houseNumber,
    houseTitle: houseMeta.title,
    houseSanskrit: houseMeta.sanskrit,
    houseDomain: houseMeta.shortDomain,
    houseSummary: houseMeta.summary,
    sign: signMeta.name,
    signRuler: signMeta.ruler,
    signElement: signMeta.element,
    signModality: signMeta.modality,
    signFlavor: signMeta.flavor,
    chartId,
    chartLensNote:
      system === 'western'
        ? 'Western natal house lens: classic psychological and everyday expression.'
        : CHART_LENS_NOTES[chartId],
    planets: parsedPlanets,
    conjunctions,
    emptyNote,
    attributionNote:
      'Traditional Vedic & classical astrology symbolism for self-reflection — not scientific prediction.',
  };
}
