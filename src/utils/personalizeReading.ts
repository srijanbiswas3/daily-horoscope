import type { HoroscopePeriod } from '../api/types';

export type SupportedReadingLang = 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';

const VEDIC_RASHI_ALIASES: Record<string, readonly string[]> = {
  aries: ['mesha', 'mesh'],
  taurus: ['vrishabha', 'vrishabh', 'vrushabha', 'vrushabh'],
  gemini: ['mithuna', 'mithun'],
  cancer: ['karka', 'kark', 'karkata'],
  leo: ['simha', 'singha', 'singh'],
  virgo: ['kanya'],
  libra: ['tula'],
  scorpio: ['vrishchika', 'vrishchik', 'vrischika', 'vrischik'],
  sagittarius: ['dhanu', 'dhanus', 'dhanush'],
  capricorn: ['makara', 'makar'],
  aquarius: ['kumbha', 'kumbh'],
  pisces: ['meena', 'meen'],
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSignPatterns(signName: string): {
  english: string;
  vedicOnly: string[];
  allPattern: string;
} {
  const english = signName.trim();
  const vedicOnly = [...(VEDIC_RASHI_ALIASES[english.toLowerCase()] ?? [])];
  const all = [english, ...vedicOnly].map(escapeRegExp);
  return {
    english,
    vedicOnly,
    allPattern: `(?:${all.join('|')})`,
  };
}

export function extractFirstName(fullName?: string | null): string {
  if (!fullName) return '';
  const cleaned = fullName.trim().split(/\s+/)[0] ?? '';
  return cleaned.replace(/^[,.;:!?\s]+|[,.;:!?\s]+$/g, '');
}

const LEAD_IN_BY_LANG: Record<SupportedReadingLang, Record<HoroscopePeriod, (name: string) => string>> = {
  en: {
    daily: (n) => `Today for ${n}`,
    weekly: (n) => `This week for ${n}`,
    monthly: (n) => `This month for ${n}`,
  },
  hi: {
    daily: (n) => `आज आपके लिए, ${n}`,
    weekly: (n) => `इस सप्ताह आपके लिए, ${n}`,
    monthly: (n) => `इस महीने आपके लिए, ${n}`,
  },
  bn: {
    daily: (n) => `আজ আপনার জন্য, ${n}`,
    weekly: (n) => `এই সপ্তাহে আপনার জন্য, ${n}`,
    monthly: (n) => `এই মাসে আপনার জন্য, ${n}`,
  },
  mr: {
    daily: (n) => `आज तुमच्यासाठी, ${n}`,
    weekly: (n) => `या आठवड्यात तुमच्यासाठी, ${n}`,
    monthly: (n) => `या महिन्यात तुमच्यासाठी, ${n}`,
  },
  ta: {
    daily: (n) => `இன்று உங்களுக்காக, ${n}`,
    weekly: (n) => `இந்த வாரம் உங்களுக்காக, ${n}`,
    monthly: (n) => `இந்த மாதம் உங்களுக்காக, ${n}`,
  },
  gu: {
    daily: (n) => `આજે તમારા માટે, ${n}`,
    weekly: (n) => `આ અઠવાડિયે તમારા માટે, ${n}`,
    monthly: (n) => `આ મહિને તમારા માટે, ${n}`,
  },
};

export function getPersonalReadingLeadIn(
  userName: string | null | undefined,
  period: HoroscopePeriod,
  language: string = 'en'
): string | null {
  const firstName = extractFirstName(userName);
  if (!firstName) return null;
  const langKey: SupportedReadingLang =
    language === 'hi' ||
    language === 'bn' ||
    language === 'mr' ||
    language === 'ta' ||
    language === 'gu'
      ? language
      : 'en';
  return LEAD_IN_BY_LANG[langKey][period](firstName);
}

/**
 * Personalizes a shared cached horoscope reading for the current user at display time
 * so we never pollute the shared `public.daily_readings` cache with one user's name.
 * Also normalizes inconsistent Vedic Rashi aliases (e.g., "Kumbha Rashi" vs "Aquarius").
 */
export function personalizeReadingText(
  text: string,
  options: {
    userName?: string | null;
    signName?: string | null;
    period?: HoroscopePeriod;
  }
): string {
  if (!text) return text;
  const firstName = extractFirstName(options.userName);
  if (!firstName) return text;

  let result = text;
  let nameInserted = result.toLowerCase().includes(firstName.toLowerCase());

  if (options.signName?.trim()) {
    const { english, vedicOnly, allPattern } = buildSignPatterns(options.signName);

    // 1. Rewrite "Today Aquarius, ..." / "This week Aquarius, ..." / "This month Kumbha Rashi, ..."
    const timeframeSignRe = new RegExp(
      `^(Today|This week|This month),?\\s+(?:the\\s+)?${allPattern}(?:\\s+(?:rashi|sign))?([,!.:])\\s+`,
      'i'
    );
    if (timeframeSignRe.test(result)) {
      result = result.replace(timeframeSignRe, (_, opener: string, punct: string) => {
        if (nameInserted) return `${opener}${punct} `;
        nameInserted = true;
        return `${opener}, ${firstName}${punct} `;
      });
    }

    // 2. Rewrite third-person "the Pisces rashi feels" / "the Kumbha Rashi feels" -> "you feel"
    result = result.replace(
      new RegExp(`\\b(?:the\\s+)?${allPattern}\\s+(?:rashi|sign)\\s+feels\\b`, 'gi'),
      'you feel'
    );
    // Clean up "Today you feel" / "This month you feel" -> "Today, you feel"
    result = result.replace(/^(Today|This week|This month)\s+you feel\b/i, '$1, you feel');

    // 3. Rewrite leading vocative "Aries, ..." / "Kumbha, ..." -> "Srijan, ..."
    const leadingSignRe = new RegExp(
      `^(?:dear\\s+)?${allPattern}(?:\\s+(?:rashi|sign))?([,!.:])\\s+`,
      'i'
    );
    if (leadingSignRe.test(result)) {
      result = result.replace(leadingSignRe, (_, punct: string) => {
        if (nameInserted) return '';
        nameInserted = true;
        return `${firstName}${punct} `;
      });
    }

    // 4. Rewrite mid/end-sentence vocative ", Aries," or ", Kumbha Rashi." -> ", Srijan," / ", Srijan."
    // Does NOT match "your Gemini Sun", "Moon in Aries", or "Capricorn season".
    const vocativeSignRe = new RegExp(
      `,\\s*${allPattern}(?:\\s+(?:rashi|sign))?([,!.?।])`,
      'gi'
    );
    result = result.replace(vocativeSignRe, (_, punct: string) => {
      if (nameInserted) {
        return punct === ',' ? ',' : punct;
      }
      nameInserted = true;
      return `, ${firstName}${punct}`;
    });

    // 5. Normalize any remaining Vedic Sanskrit Rashi alias for THIS sign (e.g., "of Kumbha" -> "of Aquarius")
    // so Daily/Weekly/Monthly never randomly switch sign naming styles.
    if (vedicOnly.length > 0) {
      const aliasRe = new RegExp(
        `\\b(?:${vedicOnly.map(escapeRegExp).join('|')})(\\s+(?:rashi|sign))?\\b`,
        'gi'
      );
      result = result.replace(aliasRe, (_, suffix?: string) =>
        suffix ? `${english}${suffix}` : english
      );
    }
  }

  // 6. If the name hasn't been woven in yet, naturally address the user after a leading timeframe opener.
  if (!nameInserted) {
    const openerRe = /^(Today|This week|This month),\s+/i;
    if (openerRe.test(result)) {
      result = result.replace(openerRe, (_, opener: string) => `${opener}, ${firstName}, `);
      nameInserted = true;
    } else {
      void options.period;
    }
  }

  return result;
}
