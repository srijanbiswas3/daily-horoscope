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
