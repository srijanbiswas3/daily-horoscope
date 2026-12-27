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
