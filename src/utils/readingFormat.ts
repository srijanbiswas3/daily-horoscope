const ABBREV_RE = /(?:^|\s)(?:e\.g|i\.e|vs|mr|mrs|ms|dr|st|no|approx|a\.m|p\.m)\.$/i;

/**
 * Splits a multi-sentence horoscope reading into clean, scannable bullet points.
 * Supports Latin punctuation (`.`, `!`, `?`), Indic danda (`।`), and newline bullets,
 * while avoiding splits on decimals, common abbreviations, or quoted fragments.
 */
export function splitReadingIntoBullets(raw: string): string[] {
  const cleaned = raw.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n+/)
    .map((line) => line.replace(/^[•\-*]\s+/, '').trim())
    .filter(Boolean);

  const sentences: string[] = [];

  for (const para of paragraphs) {
    let start = 0;
    for (let i = 0; i < para.length; i += 1) {
      const ch = para[i];
      if (ch !== '.' && ch !== '!' && ch !== '?' && ch !== '।') continue;

      // Skip decimals like 18.5
      if (ch === '.' && i > 0 && i + 1 < para.length && /\d/.test(para[i - 1]) && /\d/.test(para[i + 1])) {
        continue;
      }

      // Only split when followed by whitespace or end-of-string (or closing quote + whitespace)
      let endIdx = i;
      while (endIdx + 1 < para.length && /["”’')\]*]/.test(para[endIdx + 1])) {
        endIdx += 1;
      }
      const nextChar = para[endIdx + 1];
      if (nextChar !== undefined && !/\s/.test(nextChar)) continue;

      const candidate = para.slice(start, endIdx + 1).trim();
      if (ch === '.' && ABBREV_RE.test(candidate)) continue;

      if (candidate) {
        sentences.push(candidate);
      }
      start = endIdx + 1;
      while (start < para.length && /\s/.test(para[start])) {
        start += 1;
      }
      i = endIdx;
    }

    const tail = para.slice(start).trim();
    if (tail) {
      sentences.push(tail);
    }
  }

  return sentences;
}

export type ReadingBulletTone =
  | 'caution'
  | 'love'
  | 'career'
  | 'money'
  | 'wellness'
  | 'social'
  | 'general';

export interface ReadingBulletStyle {
  tone: ReadingBulletTone;
  emoji: string;
  color: string;
  bg: string;
}

const GENERAL_EMOJIS = ['✨', '🌙', '⭐', '🔮'] as const;

const TONE_MATCHERS: readonly {
  tone: Exclude<ReadingBulletTone, 'general'>;
  emoji: string;
  color: string;
  bg: string;
  re: RegExp;
}[] = [
  {
    tone: 'caution',
    emoji: '⚠️',
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.12)',
    re: /(\bcaution\b|\bcareful\b|\bwarning\b|\bwatch\s+out\b|\bavoid\b|\bsecond[-\s]?guess\b|\bretrograde\b|\bdelay\w*\b|\bconflict\w*\b|\bargument\w*\b|\bburnout\b|\balert\b|\brisk\w*\b|\bdrama\b|\btension\b|सावधान|सतर्क|चेतावनी|সতর্ক|काळजी|கவனம்|સાવચેત)/i,
  },
  {
    tone: 'love',
    emoji: '💖',
    color: '#F472B6',
    bg: 'rgba(244, 114, 182, 0.12)',
    re: /(\blove\b|\bromanc\w*\b|\bcrush\b|\bpartner\b|\brelationship\w*\b|\bdate\b|\bdating\b|\bheart\b|\bflirt\w*\b|\bmarriage\b|\bchemistry\b|\baffection\b|\bexes\b|\bbond\b|प्यार|प्रेम|रिश्त|প্রেম|ভালোবাসা|नाते|कாதல்|காதல்|પ્રેમ)/i,
  },
  {
    tone: 'money',
    emoji: '💸',
    color: '#34D399',
    bg: 'rgba(52, 211, 153, 0.12)',
    re: /(\bmoney\b|\bcash\b|\bspend\w*\b|\bbudget\w*\b|\binvest\w*\b|\bfinanc\w*\b|\bwealth\b|\bsalary\b|\bpay\b|\bdeal\w*\b|\bprofit\b|\bsavings?\b|\bwallet\b|\bincome\b|धन|पैस|निवेश|অর্থ|টাকা|पैसे|பணம்|નાણાં)/i,
  },
  {
    tone: 'career',
    emoji: '💼',
    color: '#60A5FA',
    bg: 'rgba(96, 165, 250, 0.12)',
    re: /(\bwork\b|\bcareer\b|\bjob\b|\bboss\b|\bcoworker\w*\b|\bcolleague\w*\b|\bmeeting\w*\b|\bproject\w*\b|\boffice\b|\bpitch\w*\b|\bstudy\w*\b|\bdeadline\w*\b|\bhustle\b|\bpromotion\b|\bemail\b|\breply\b|\broom\b|\blunch\b|\bteam\b|काम|करियर|नौकरी|কাজ|ক্যারিয়ার|करिअर|வேலை|કામ)/i,
  },
  {
    tone: 'wellness',
    emoji: '🌿',
    color: '#A78BFA',
    bg: 'rgba(167, 139, 250, 0.12)',
    re: /(\bhealth\b|\brest\b|\bsleep\b|\benergy\b|\bcalm\b|\bbreathe\b|\bwalk\b|\bgym\b|\bworkout\b|\bmind\b|\bpeace\b|\bbattery\b|\brecharge\b|\bself[-\s]?care\b|\bheal\w*\b|स्वास्थ्य|आराम|नींद|স্বাস্থ্য|বিশ্রাম|आरोग्य|உடல்நலம்|સ્વાસ્થ્ય)/i,
  },
  {
    tone: 'social',
    emoji: '💬',
    color: '#FB923C',
    bg: 'rgba(251, 146, 60, 0.12)',
    re: /(\bfriend\w*\b|\bfamily\b|\bgroup\b|\bchat\w*\b|\btext\w*\b|\bmessage\w*\b|\bcall\b|\bdm\b|\bjoke\b|\bseen\b|\bdinner\b|\bparty\b|\bhangout\b|\bping\w*\b|दोस्त|परिवार|বন্ধু|মित्र|मित्र|நண்பர்|મિત્ર)/i,
  },
];

/**
 * Classifies a reading sentence into a color-coded tone and emoji
 * so Daily, Weekly, and Monthly readings look vivid and easy to scan.
 */
export function classifyReadingBullet(
  text: string,
  index = 0,
  fallbackColor = '#E879F9',
  fallbackBg = 'rgba(232, 121, 249, 0.12)'
): ReadingBulletStyle {
  for (const matcher of TONE_MATCHERS) {
    if (matcher.re.test(text)) {
      return {
        tone: matcher.tone,
        emoji: matcher.emoji,
        color: matcher.color,
        bg: matcher.bg,
      };
    }
  }
  return {
    tone: 'general',
    emoji: GENERAL_EMOJIS[index % GENERAL_EMOJIS.length],
    color: fallbackColor,
    bg: fallbackBg,
  };
}

const HAS_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2648}-\u{2653}\u{263D}-\u{2647}]/u;

// Ordered carefully: specific multi-word phrases & mood cues before single words.
const INLINE_EMOJI_RULES: readonly { re: RegExp; emoji: string }[] = [
  // Tone & action cues
  {
    re: /\b(ambition|ambitious|passion|passionate|bold|fearless|courage)\b/gi,
    emoji: '🔥',
  },
  {
    re: /\b(sharpens focus|focus|precision|target|locked in)\b/gi,
    emoji: '🎯',
  },
  {
    re: /\b(study|studying|learning|reading|research|education|exams?)\b/gi,
    emoji: '📚',
  },
  {
    re: /\b(lights up|shines?|glows?|illuminates?|sparks?)\b/gi,
    emoji: '✨',
  },
  {
    re: /\b(creative work|ship|launch|breakthrough|momentum|exciting|level up)\b/gi,
    emoji: '🚀',
  },
  {
    re: /\b(\d+\s*(?:days?|weeks?|months?|hours?)|soon|patience|timing|deadline|deadlines)\b/gi,
    emoji: '⏳',
  },
  {
    re: /\b(overspend|overspending|rushing|burnout|conflicts?|arguments?|tension|delays?|careful|caution)\b/gi,
    emoji: '⚠️',
  },
  // Life domains
  {
    re: /\b(partners?|romance|romantic|crush|relationships?|dating|love|heart|marriage)\b/gi,
    emoji: '💖',
  },
  {
    re: /\b(career|work|job|boss|coworkers?|colleagues?|meetings?|projects?|office|hustle)\b/gi,
    emoji: '💼',
  },
  {
    re: /\b(money|cash|wealth|budget|spending|savings?|wallet|finances?|financial|income|bills?)\b/gi,
    emoji: '💸',
  },
  {
    re: /\b(rest|sleep|nap|health|wellness|workout|gym|breathe|walk|recharge)\b/gi,
    emoji: '🌿',
  },
  {
    re: /\b(calm|peace|mood|emotions?|feelings?|stress|pause|mind)\b/gi,
    emoji: '🧘',
  },
  {
    re: /\b(friends?|family|chat|messages?|text|reply|call|conversations?|network)\b/gi,
    emoji: '💬',
  },
  // Zodiac signs
  { re: /\bAries\b/gi, emoji: '♈' },
  { re: /\bTaurus\b/gi, emoji: '♉' },
  { re: /\bGemini\b/gi, emoji: '♊' },
  { re: /\bCancer\b/gi, emoji: '♋' },
  { re: /\bLeo\b/gi, emoji: '♌' },
  { re: /\bVirgo\b/gi, emoji: '♍' },
  { re: /\bLibra\b/gi, emoji: '♎' },
  { re: /\bScorpio\b/gi, emoji: '♏' },
  { re: /\bSagittarius\b/gi, emoji: '♐' },
  { re: /\bCapricorn\b/gi, emoji: '♑' },
  { re: /\bAquarius\b/gi, emoji: '♒' },
  { re: /\bPisces\b/gi, emoji: '♓' },
  // Classical planets (placed once per mention style so it never clutters)
  { re: /\bMercury\b/gi, emoji: '☿️' },
  { re: /\bJupiter\b/gi, emoji: '♃' },
  { re: /\bVenus\b/gi, emoji: '♀️' },
  { re: /\bSaturn\b/gi, emoji: '♄' },
  { re: /\bMars\b/gi, emoji: '♂️' },
  { re: /\bMoon\b/gi, emoji: '🌙' },
  { re: /\bSun\b/gi, emoji: '☀️' },
  { re: /\bRahu\b/gi, emoji: '☊' },
  { re: /\bKetu\b/gi, emoji: '☋' },
];

/**
 * Weaves tasteful, topic/tone/planet/sign inline emojis into reading & insight
 * text when it does not already contain emojis (keeps LLM-generated emojis untouched).
 */
export function withInlineEmojis(text: string, maxEmojis = 3): string {
  const trimmed = text.trim();
  if (!trimmed || maxEmojis <= 0 || HAS_EMOJI_RE.test(trimmed)) {
    return trimmed;
  }

  const candidates: { start: number; end: number; emoji: string }[] = [];
  for (const rule of INLINE_EMOJI_RULES) {
    let m: RegExpExecArray | null;
    rule.re.lastIndex = 0;
    while ((m = rule.re.exec(trimmed)) !== null) {
      candidates.push({
        start: m.index,
        end: m.index + m[0].length,
        emoji: rule.emoji,
      });
      // For planetary/sign rules, keep only the first occurrence check simple;
      // duplicate emoji filtering below prevents repeats anyway.
      break;
    }
    rule.re.lastIndex = 0;
  }
  // Prefer earlier matches, and longer phrase matches when starting at same position.
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);

  const chosen: { start: number; end: number; emoji: string }[] = [];
  const usedEmojis = new Set<string>();
  for (const cand of candidates) {
    if (chosen.length >= maxEmojis) break;
    if (usedEmojis.has(cand.emoji)) continue;
    // Prevent overlapping keyword spans or back-to-back emojis inside the same word chunk.
    const overlaps = chosen.some(
      (c) => cand.start < c.end && cand.end > c.start
    );
    if (overlaps) continue;
    chosen.push(cand);
    usedEmojis.add(cand.emoji);
  }

  if (chosen.length === 0) {
    return trimmed;
  }

  // Insert from end to start so earlier indices remain valid.
  chosen.sort((a, b) => b.end - a.end);
  let out = trimmed;
  for (const { end, emoji } of chosen) {
    out = `${out.slice(0, end)} ${emoji}${out.slice(end)}`;
  }
  return out;
}

export type SentenceMood = 'good' | 'caution' | 'tricky' | 'neutral';

export interface SentenceMoodStyle {
  mood: SentenceMood;
  color?: string;
  bg?: string;
}

const GOOD_MOOD_RE =
  /(\blucky\b|\bsmooth\w*\b|\bbright\w*\b|\bwin\w*\b|\bopportunit\w*\b|\bboost\w*\b|\bspark\w*\b|\bflow\w*\b|\bgood\s+news\b|\bclicks?\b|\bmagic\b|\beffortless\w*\b|\bpeace\w*\b|\brelief\b|\bsweet\b|\bconfidence\b|\bconfident\b|\bcharm\w*\b|\bwarm\w*\b|\bbreakthrough\b|\bfavor\b|\bfavour\b|\bgreen\s+light\b|शुभ|अच्छ|सफल|सुखद|লাভ|শুভ|सुंदर|சிறப்ப|શુભ)/i;

const TRICKY_MOOD_RE =
  /(\bdrained\b|\bheavy\b|\bawkward\b|\bclash\w*\b|\bstubborn\b|\bmessy\b|\bfrustrat\w*\b|\boverthink\w*\b|\bannoy\w*\b|\bghost\w*\b|\bexhaust\w*\b|\bstress\w*\b|\btense\b|\bcold\b|\buneasy\b|\bconflict\w*\b|\bargument\w*\b|\bburnout\b|\bseen\b|\bquiet\s+distance\b|तनाव|थकान|उलझ|बहस|চাপ|ক্লান্ত|ताण|மன\s*அழுத்த|તણાવ)/i;

const CAUTION_MOOD_RE =
  /(\bcaution\b|\bcareful\b|\bwarning\b|\bwatch\s+out\b|\bavoid\b|\bsecond[-\s]?guess\b|\bretrograde\b|\bdelay\w*\b|\balert\b|\brisk\w*\b|\bdrama\b|\bhesitat\w*\b|\bslow\s+down\b|\bheads[-\s]?up\b|सावधान|सतर्क|चेतावनी|সতর্ক|काळजी|கவனம்|સાવચેત)/i;

/**
 * Classifies a sentence into a subtle good / caution / tricky / neutral mood tint
 * so natural paragraph readings carry gentle color cues without feeling like a task list.
 */
export function getSentenceMoodStyle(
  text: string,
  isLight = false
): SentenceMoodStyle {
  if (CAUTION_MOOD_RE.test(text)) {
    return {
      mood: 'caution',
      color: isLight ? '#92400E' : '#FDE68A',
      bg: isLight ? 'rgba(245, 158, 11, 0.14)' : 'rgba(251, 191, 36, 0.14)',
    };
  }
  if (TRICKY_MOOD_RE.test(text)) {
    return {
      mood: 'tricky',
      color: isLight ? '#9F1239' : '#FECDD3',
      bg: isLight ? 'rgba(244, 63, 94, 0.10)' : 'rgba(251, 113, 133, 0.14)',
    };
  }
  if (GOOD_MOOD_RE.test(text)) {
    return {
      mood: 'good',
      color: isLight ? '#065F46' : '#A7F3D0',
      bg: isLight ? 'rgba(16, 185, 129, 0.11)' : 'rgba(52, 211, 153, 0.13)',
    };
  }
  return { mood: 'neutral' };
}

export interface ReadingMoodBadge {
  mood: 'good' | 'mixed' | 'caution' | 'balanced';
  label: string;
  emoji: string;
  color: string;
  bg: string;
}

export function getReadingMoodBadge(
  text: string,
  hasCautionCallout: boolean,
  isLight = false
): ReadingMoodBadge {
  const sentences = splitReadingIntoBullets(text);
  let goodCount = 0;
  let cautionCount = hasCautionCallout ? 1 : 0;
  let trickyCount = 0;

  for (const s of sentences) {
    const mood = getSentenceMoodStyle(s, isLight).mood;
    if (mood === 'good') goodCount += 1;
    else if (mood === 'caution') cautionCount += 1;
    else if (mood === 'tricky') trickyCount += 1;
  }

  if (goodCount > 0 && cautionCount + trickyCount > 0) {
    return {
      mood: 'mixed',
      label: 'Mixed vibe',
      emoji: '🌤️',
      color: isLight ? '#92400E' : '#FDE68A',
      bg: isLight ? 'rgba(245, 158, 11, 0.14)' : 'rgba(251, 191, 36, 0.14)',
    };
  }
  if (goodCount > 0) {
    return {
      mood: 'good',
      label: 'Smooth vibe',
      emoji: '✨',
      color: isLight ? '#047857' : '#6EE7B7',
      bg: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(52, 211, 153, 0.14)',
    };
  }
  if (trickyCount > 0) {
    return {
      mood: 'caution',
      label: 'Gentle pace',
      emoji: '🌙',
      color: isLight ? '#9F1239' : '#FDA4AF',
      bg: isLight ? 'rgba(244, 63, 94, 0.10)' : 'rgba(251, 113, 133, 0.14)',
    };
  }
  if (cautionCount > 0) {
    return {
      mood: 'caution',
      label: 'Slight caution',
      emoji: '⚠️',
      color: isLight ? '#92400E' : '#FDE68A',
      bg: isLight ? 'rgba(245, 158, 11, 0.14)' : 'rgba(251, 191, 36, 0.14)',
    };
  }
  return {
    mood: 'balanced',
    label: 'Steady vibe',
    emoji: '🔮',
    color: isLight ? '#433860' : '#DDD6FE',
    bg: isLight ? 'rgba(99, 102, 241, 0.10)' : 'rgba(167, 139, 250, 0.14)',
  };
}

/**
 * Returns a clean 1–2 sentence preview (with word-boundary fallback for long single sentences)
 * so Vibe Check and Life Area cards stay scannable with a "See more" toggle.
 */
export function previewSentences(
  raw: string,
  maxSentences = 2,
  maxChars = 165
): { preview: string; truncated: boolean } {
  const cleaned = raw.trim();
  if (!cleaned) return { preview: '', truncated: false };

  const sentences = splitReadingIntoBullets(cleaned);
  if (sentences.length > maxSentences) {
    return {
      preview: sentences.slice(0, maxSentences).join(' '),
      truncated: true,
    };
  }

  if (cleaned.length > maxChars) {
    // Prefer keeping just sentence 1 if there are 2 sentences and the combined pair is long
    if (sentences.length === 2 && sentences[0].length <= maxChars && sentences[0].length >= 45) {
      return {
        preview: sentences[0],
        truncated: true,
      };
    }
    const slice = cleaned.slice(0, maxChars);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace > maxChars * 0.55 ? slice.slice(0, lastSpace) : slice;
    return {
      preview: `${cut.replace(/[,;:\s]+$/, '')}…`,
      truncated: true,
    };
  }

  return { preview: cleaned, truncated: false };
}

export type DailyPointKey = 'lookout' | 'love' | 'todo' | 'avoid' | 'emotion' | 'caution';

export interface DailyPointItem {
  key: DailyPointKey;
  label: string;
  emoji: string;
  color: string;
  bg: string;
  text: string;
}

const DAILY_POINT_META: Record<
  DailyPointKey,
  {
    emoji: string;
    labels: Record<'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu', string>;
    lightColor: string;
    darkColor: string;
    lightBg: string;
    darkBg: string;
  }
> = {
  lookout: {
    emoji: '👀',
    labels: {
      en: 'Look out for',
      hi: 'ध्यान रखें',
      bn: 'খেয়াল রাখুন',
      mr: 'लक्ष ठेवा',
      ta: 'கவனிக்க வேண்டியவை',
      gu: 'ધ્યાન રાખો',
    },
    lightColor: '#1D4ED8',
    darkColor: '#93C5FD',
    lightBg: 'rgba(59, 130, 246, 0.10)',
    darkBg: 'rgba(59, 130, 246, 0.15)',
  },
  love: {
    emoji: '💬',
    labels: {
      en: 'Love & People',
      hi: 'प्यार और लोग',
      bn: 'প্রেম ও মানুষ',
      mr: 'प्रेम आणि लोक',
      ta: 'காதல் & உறவுகள்',
      gu: 'પ્રેમ અને લોકો',
    },
    lightColor: '#BE185D',
    darkColor: '#F9A8D4',
    lightBg: 'rgba(236, 72, 153, 0.09)',
    darkBg: 'rgba(236, 72, 153, 0.15)',
  },
  todo: {
    emoji: '✅',
    labels: {
      en: 'Good to do',
      hi: 'क्या करें',
      bn: 'করলে ভালো',
      mr: 'काय करावे',
      ta: 'செய்யலாம்',
      gu: 'શું કરવું',
    },
    lightColor: '#047857',
    darkColor: '#6EE7B7',
    lightBg: 'rgba(16, 185, 129, 0.10)',
    darkBg: 'rgba(16, 185, 129, 0.15)',
  },
  avoid: {
    emoji: '🚫',
    labels: {
      en: 'Avoid',
      hi: 'बचें',
      bn: 'এড়িয়ে চলুন',
      mr: 'टाळा',
      ta: 'தவிர்க்கவும்',
      gu: 'ટાળો',
    },
    lightColor: '#BE123C',
    darkColor: '#FDA4AF',
    lightBg: 'rgba(244, 63, 94, 0.09)',
    darkBg: 'rgba(244, 63, 94, 0.15)',
  },
  emotion: {
    emoji: '🧠',
    labels: {
      en: 'Emotion check',
      hi: 'मन का हाल',
      bn: 'মনের অবস্থা',
      mr: 'मनाची स्थिती',
      ta: 'மனநிலை',
      gu: 'મનની સ્થિતિ',
    },
    lightColor: '#6D28D9',
    darkColor: '#C4B5FD',
    lightBg: 'rgba(139, 92, 246, 0.10)',
    darkBg: 'rgba(139, 92, 246, 0.15)',
  },
  caution: {
    emoji: '⚠️',
    labels: {
      en: 'Caution',
      hi: 'सावधानी',
      bn: 'সতর্কতা',
      mr: 'काळजी',
      ta: 'கவனம்',
      gu: 'સાવધાની',
    },
    lightColor: '#92400E',
    darkColor: '#FDE68A',
    lightBg: 'rgba(245, 158, 11, 0.13)',
    darkBg: 'rgba(251, 191, 36, 0.15)',
  },
};

function makeDailyPoint(
  key: DailyPointKey,
  text: string,
  language: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu',
  isLight: boolean
): DailyPointItem {
  const m = DAILY_POINT_META[key];
  return {
    key,
    label: m.labels[language] ?? m.labels.en,
    emoji: m.emoji,
    color: isLight ? m.lightColor : m.darkColor,
    bg: isLight ? m.lightBg : m.darkBg,
    text: text.trim(),
  };
}

const LABELED_LINE_RE: readonly { key: DailyPointKey; re: RegExp }[] = [
  {
    key: 'lookout',
    re: /^(?:👀\s*)?(?:look\s*out\s*for|watch\s*for|expect|ध्यान\s*रखें|খেয়াল\s*রাখুন|लक्ष\s*ठेवा|கவனிக்க\s*வேண்டியவை|ધ્યાન\s*રાખો)\s*:\s*(.+)$/i,
  },
  {
    key: 'love',
    re: /^(?:💬\s*)?(?:love\s*&\s*people|love\s+and\s+people|people\s*&\s*love|love|प्यार\s*और\s*लोग|প্রেম\s*ও\s*মানুষ|प्रेम\s*आणि\s*लोक|காதல்\s*&\s*உறவுகள்|પ્રેમ\s*અને\s*લોકો)\s*:\s*(.+)$/i,
  },
  {
    key: 'todo',
    re: /^(?:✅\s*)?(?:good\s*to\s*do|go\s*for|do|try|क्या\s*करें|করলে\s*ভালো|काय\s*करावे|செய்யலாம்|શું\s*કરવું)\s*:\s*(.+)$/i,
  },
  {
    key: 'avoid',
    re: /^(?:🚫\s*)?(?:avoid|skip|don'?t|बचें|এড়িয়ে\s*চলুন|टाळा|தவிர்க்கவும்|ટાળો)\s*:\s*(.+)$/i,
  },
  {
    key: 'emotion',
    re: /^(?:🧠\s*)?(?:emotion\s*check|mood|feelings|mind|मन\s*का\s*हाल|মনের\s*অবস্থা|मनाची\s*स्थिती|மனநிலை|મનની\s*સ્થિતિ)\s*:\s*(.+)$/i,
  },
  {
    key: 'caution',
    re: /^(?:⚠️?\s*)?(?:caution|heads\s*up|warning|सावधानी|সতর্কতা|काळजी|கவனம்|સાવધાની)\s*:\s*(.+)$/i,
  },
];

/**
 * Parses labeled daily horoscope lines into structured points.
 * Returns `[]` for unlabeled legacy text so it renders as plain bullet points as-is.
 */
export function parseDailyPoints(
  rawText: string,
  language: 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu' = 'en',
  isLight = false
): DailyPointItem[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const lines = cleaned
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  const parsed: DailyPointItem[] = [];
  for (const line of lines) {
    for (const matcher of LABELED_LINE_RE) {
      const m = line.match(matcher.re);
      if (m && m[1]?.trim()) {
        parsed.push(makeDailyPoint(matcher.key, m[1], language, isLight));
        break;
      }
    }
  }

  // Only return labeled daily points when the reading actually has real labeled lines.
  // Plain/legacy readings should render as simple bullet points as-is without guessed labels.
  return parsed.length >= 2 ? parsed : [];
}

export type ClassicalPlanet =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn';

export interface DailyLuckyInfo {
  colorName: string;
  colorSwatch: string;
  number: number;
  rulerName: string;
  dayLordName: string | null;
  dayLabel: string;
  contextValue: string;
  sourceNote: string;
}

interface ClassicalPlanetInfo {
  name: string;
  number: number;
  colorName: string;
  colorSwatch: string;
  // Brihat Parashara Hora Shastra (BPHS) natural planetary friendships (Naisargika Maitri).
  friends: readonly ClassicalPlanet[];
}

const PLANET_INFO: Record<ClassicalPlanet, ClassicalPlanetInfo> = {
  sun: {
    name: 'Sun',
    number: 1,
    colorName: 'Gold',
    colorSwatch: '#EAB308',
    friends: ['moon', 'mars', 'jupiter'],
  },
  moon: {
    name: 'Moon',
    number: 2,
    colorName: 'Pearl',
    colorSwatch: '#E5E7EB',
    friends: ['sun', 'mercury'],
  },
  mars: {
    name: 'Mars',
    number: 9,
    colorName: 'Crimson',
    colorSwatch: '#DC2626',
    friends: ['sun', 'moon', 'jupiter'],
  },
  mercury: {
    name: 'Mercury',
    number: 5,
    colorName: 'Emerald',
    colorSwatch: '#10B981',
    friends: ['sun', 'venus'],
  },
  jupiter: {
    name: 'Jupiter',
    number: 3,
    colorName: 'Saffron',
    colorSwatch: '#F59E0B',
    friends: ['sun', 'moon', 'mars'],
  },
  venus: {
    name: 'Venus',
    number: 6,
    colorName: 'Ivory',
    colorSwatch: '#E5DEC9',
    friends: ['mercury', 'saturn'],
  },
  saturn: {
    name: 'Saturn',
    number: 8,
    colorName: 'Indigo',
    colorSwatch: '#4F46E5',
    friends: ['mercury', 'venus'],
  },
};

// Traditional ruling planets shared by Vedic Jyotish and classical Western astrology.
const SIGN_RULERS: Record<string, ClassicalPlanet> = {
  aries: 'mars',
  taurus: 'venus',
  gemini: 'mercury',
  cancer: 'moon',
  leo: 'sun',
  virgo: 'mercury',
  libra: 'venus',
  scorpio: 'mars',
  sagittarius: 'jupiter',
  capricorn: 'saturn',
  aquarius: 'saturn',
  pisces: 'jupiter',
};

// Classical weekday lords (Vara): 0 = Sunday .. 6 = Saturday.
const WEEKDAY_LORDS: readonly { planet: ClassicalPlanet; shortDay: string }[] = [
  { planet: 'sun', shortDay: 'Sun' },
  { planet: 'moon', shortDay: 'Mon' },
  { planet: 'mars', shortDay: 'Tue' },
  { planet: 'mercury', shortDay: 'Wed' },
  { planet: 'jupiter', shortDay: 'Thu' },
  { planet: 'venus', shortDay: 'Fri' },
  { planet: 'saturn', shortDay: 'Sat' },
];

function parseWeekday(dateKey: string): number | null {
  const trimmed = dateKey.trim();
  if (!trimmed || /^(weekly|monthly):/i.test(trimmed)) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const dt = new Date(year, month - 1, day);
    if (
      dt.getFullYear() === year &&
      dt.getMonth() === month - 1 &&
      dt.getDate() === day
    ) {
      return dt.getDay();
    }
    return null;
  }

  // Only accept full date strings containing a day number + 4-digit year.
  if (/\d{1,2}/.test(trimmed) && /\b\d{4}\b/.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).getDay();
    }
  }
  return null;
}

/**
 * Computes traditional color, number, and planetary ruler correspondences strictly
 * from Brihat Parashara Hora Shastra (BPHS) sign rulers, natural planetary friendships
 * (Naisargika Maitri), and the real weekday lord (Vara). Zero hashes or fake time slots.
 */
export function getDailyLuckyInfo(signKey: string, dateKey: string): DailyLuckyInfo {
  const normalizedSign = signKey.trim().toLowerCase();
  const rulerKey = SIGN_RULERS[normalizedSign] ?? 'mars';
  const ruler = PLANET_INFO[rulerKey];
  const weekday = parseWeekday(dateKey);

  if (weekday === null) {
    return {
      colorName: ruler.colorName,
      colorSwatch: ruler.colorSwatch,
      number: ruler.number,
      rulerName: ruler.name,
      dayLordName: null,
      dayLabel: 'Ruling Planet',
      contextValue: ruler.name,
      sourceNote: `Traditional BPHS symbolism · Sign ruler: ${ruler.name}`,
    };
  }

  const dayEntry = WEEKDAY_LORDS[weekday];
  const dayLord = PLANET_INFO[dayEntry.planet];
  const isRulerDay = dayEntry.planet === rulerKey;
  const isFriendDay = ruler.friends.includes(dayEntry.planet);
  const activePlanet = isRulerDay || isFriendDay ? dayLord : ruler;

  const sourceNote = isRulerDay
    ? `Traditional BPHS symbolism · ${dayEntry.shortDay} is ruled by ${ruler.name}`
    : isFriendDay
      ? `Traditional BPHS symbolism · ${dayEntry.shortDay} lord ${dayLord.name} befriends ${ruler.name}`
      : `Traditional BPHS symbolism · Anchored to sign ruler ${ruler.name}`;

  return {
    colorName: activePlanet.colorName,
    colorSwatch: activePlanet.colorSwatch,
    number: activePlanet.number,
    rulerName: ruler.name,
    dayLordName: dayLord.name,
    dayLabel: 'Ruler & Day',
    contextValue: `${ruler.name} · ${dayEntry.shortDay}`,
    sourceNote,
  };
}
