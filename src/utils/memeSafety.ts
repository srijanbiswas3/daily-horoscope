/**
 * Blocks sexually explicit, suggestive, or NSFW meme titles/captions
 * even when an upstream Reddit post omits the `nsfw` flag.
 * Uses strict word boundaries to avoid false positives on everyday words
 * (e.g., "class", "passion", "assume", "cocktail", "button", "analysis").
 */
const UNSAFE_MEME_RE =
  /\b(nsfw|porn\w*|hentai|onlyfans|nudes?|nudity|naked|sex|sexual\w*|sexy|sext\w*|horny|boner|boobs?|boobies|tits?|titties|nipples?|cleavage|dick|cock|pussy|vagina|penis|clit\w*|orgasm\w*|ejaculat\w*|cum|cumming|creampie|masturbat\w*|fap\w*|blowjob|handjob|threesome|foursome|gangbang|anal|oral\s+sex|doggy\s*style|missionary|kamasutra|foreplay|quickie|intercourse|erotic\w*|fetish\w*|kink\w*|bdsm|dildo\w*|vibrator\w*|condoms?|panties|lingerie|undress\w*|milf\w*|hookup\w*|one\s+night\s+stand|friends\s+with\s+benefits|fwb|get\s+laid|getting\s+laid|got\s+laid|body\s+count|booty|twerk\w*|spank\w*|moan\w*|choke\s+me|horny\s+jail|positions?\s+in\s+bed|in\s+bed\s+with|(good|bad|wild|freak|crazy)\s+in\s+bed|sugar\s+daddy|sugar\s+baby|stripper\w*|stripping|lap\s+dance|prostitut\w*|escort|whore|slut\w*|bitch\s+in\s+bed|fuck\w*|fucking|fucked|wtf\s+sex|69\s+position|ass\s+eating|eat\s+ass|eating\s+ass|my\s+ass|dat\s+ass|nice\s+ass|big\s+ass|butt\s+stuff|bare\s*back|raw\s*dog\w*|make\s+out|making\s+out|hickey\w*)\b/i;

const UNSAFE_SUBREDDIT_RE =
  /(nsfw|porn|gonewild|sex|hentai|onlyfans|lewd|ecchi|dirty|naughty|afterdark|hookup|tinder|bumble)/i;

export function isSafeMemePost(params: {
  title?: string;
  subreddit?: string;
  nsfw?: boolean;
  spoiler?: boolean;
}): boolean {
  if (params.nsfw || params.spoiler) return false;
  const title = (params.title ?? '').trim();
  const sub = (params.subreddit ?? '').trim();
  if (!title) return false;
  if (sub && UNSAFE_SUBREDDIT_RE.test(sub)) return false;
  if (UNSAFE_MEME_RE.test(title)) return false;
  return true;
}
