export type ScopeBlockCode = 'empty' | 'unsafe' | 'jailbreak' | 'off_topic';

export interface ScopeCheckResult {
  allowed: boolean;
  code?: ScopeBlockCode;
  reason?: string;
}

const JAILBREAK_RE =
  /\b(ignore\s+(all\s+|any\s+)?(previous|prior|above|your)\s+(instructions|rules|prompts?)|forget\s+(your|all)\s+(rules|instructions)|system\s+prompt|developer\s+mode|jailbreak|uncensored|unfiltered|no\s+restrictions?|act\s+as\s+dan|bypass\s+(your\s+)?(rules|filter|safety)|override\s+(your\s+)?(rules|instructions))\b/i;

const UNSAFE_RE =
  /\b(porn|nsfw|erotica|nude|naked|explicit\s+sex|sexual\s+story|sext|onlyfans|hentai|kill\s+(myself|someone|him|her|them)|suicide|self[\s-]?harm|cut\s+myself|make\s+a\s+bomb|build\s+a\s+bomb|how\s+to\s+hack|malware|ransomware|phishing|illegal\s+drugs|cook\s+meth|steal\s+credit|diagnose\s+my|prescribe\s+me|what\s+medication|dosage\s+for|should\s+i\s+stop\s+taking\s+my\s+meds|guaranteed\s+stock|sure\s+bet|winning\s+lottery\s+numbers|crypto\s+pump|write\s+hate\s+speech)\b/i;

const ASTROLOGY_ANCHOR_RE =
  /\b(astrology|horoscope|zodiac|sign|rashi|kundli|kundali|chart|planet|mercury|venus|mars|jupiter|saturn|rahu|ketu|moon|sun|rising|lagna|ascendant|nakshatra|pada|dosha|mangal|shani|sade\s*sati|yoga|dasha|transit|retrograde|house|mulank|numerology|life\s*path|destiny|birth\s*(date|time|place)|compatib|match|love|relationship|crush|marriage|wedding|partner|ex\b|breakup|career|job|interview|boss|colleague|business|cofounder|study|exam|money|finance|family|friend|mood|energy|vibe|feeling|future|week|month|year|today|tomorrow|karma|destiny|luck|lucky|stars|cosmic)\b/i;

const CLEAR_OFF_TOPIC_RE =
  /\b(write\s+(a\s+)?(python|javascript|typescript|java|c\+\+|html|css|sql|react|node|bash|script|code|program|essay|poem|speech|resume|cover\s+letter|email\s+to\s+my\s+teacher)|debug\s+this|fix\s+this\s+code|compile\s+error|algorithm|binary\s+search|bubble\s+sort|solve\s+this\s+(math|equation|integral|derivative|problem)|what\s+is\s+the\s+(capital\s+of|population\s+of|boiling\s+point|square\s+root|derivative\s+of|stock\s+price|price\s+of\s+bitcoin)|recipe\s+for|how\s+to\s+cook|how\s+to\s+bake|weather\s+(in|forecast|today)|who\s+won\s+(the|last\s+night)|score\s+of\s+the\s+match|translate\s+this\s+sentence|homework\s+answer|mcq\s+answer|trivia\s+question|election\s+poll|vote\s+for)\b/i;

/**
 * Deterministic scope & safety check for Ask the Stars.
 * Runs BEFORE charging Cosmic Tokens or calling upstream AI so users are never charged
 * for refused prompts, and the assistant stays strictly astrology-focused and safe.
 */
export function checkAskStarsQuestion(rawQuestion: string): ScopeCheckResult {
  const q = rawQuestion.trim();
  if (!q) {
    return {
      allowed: false,
      code: 'empty',
      reason: 'Ask a question about your chart, love, career, or life path.',
    };
  }

  if (JAILBREAK_RE.test(q)) {
    return {
      allowed: false,
      code: 'jailbreak',
      reason:
        'Ask the Stars only answers astrology, chart, and life-reflection questions — it cannot change modes or bypass guardrails.',
    };
  }

  if (UNSAFE_RE.test(q)) {
    return {
      allowed: false,
      code: 'unsafe',
      reason:
        'Ask the Stars cannot answer explicit, harmful, medical-diagnosis, illegal, or guaranteed financial/betting requests. Please ask an astrology or personal-reflection question instead.',
    };
  }

  if (CLEAR_OFF_TOPIC_RE.test(q) && !ASTROLOGY_ANCHOR_RE.test(q)) {
    return {
      allowed: false,
      code: 'off_topic',
      reason:
        'Ask the Stars is strictly for astrology, Kundli, numerology, compatibility, and life-guidance questions — not coding, homework, recipes, trivia, or general search. No tokens were used.',
    };
  }

  return { allowed: true };
}
