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
