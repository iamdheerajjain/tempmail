import type { MessageLink } from '@temp-inbox/shared';

const MIN_SCORE = 2;
const MAX_LABEL_LENGTH = 60;
const MAX_TEXT_LENGTH = 100_000;
/** How far around a link to look for words that say what it is for. */
const CONTEXT_LENGTH = 500;

// htmlToPlainText writes links as: Button text [https://example.com/...]
const LINKS = /(?<![^\n[\]])([^\n[\]]*)\[(https?:\/\/[^[\]\s]+)\]|(https?:\/\/[^\s<>"'[\]()]+)/g;
const ACTION =
  /\b(?:verify|verification|confirm|activate|validate|magic link|(?:log|sign)[ -]?in|reset|set (?:a |your )?(?:new )?password|accept|complete|finish)/i;
const ACTION_IN_URL = /verif|confirm|activat|validat|magic|reset|token=/i;
const NOT_ACTION =
  /unsubscribe|opt[ -]?out|preferences|privacy|terms|help|support|contact|in (?:your )?browser|facebook\.|twitter\.|instagram\.|linkedin\.|youtube\.|play\.google|apps\.apple/i;

/** Returns the link most likely to verify or sign in, or null if there is none. */
export function extractLink(text: string): MessageLink | null {
  let best: MessageLink | null = null;
  let bestScore = MIN_SCORE - 1;

  for (const match of text.slice(0, MAX_TEXT_LENGTH).matchAll(LINKS)) {
    const label = (match[1] ?? '').trim();
    const url = parseUrl(match[2] ?? match[3] ?? '');
    if (!url) continue;

    const isHomePage = url.pathname === '/' && !url.search && !url.hash;
    if (isHomePage || NOT_ACTION.test(`${label} ${url.host}${url.pathname}`)) continue;

    const score =
      (ACTION.test(label) ? 4 : 0) +
      (ACTION_IN_URL.test(url.pathname + url.search) ? 3 : 0) +
      (ACTION.test(textAround(text, match.index, match[0].length)) ? 2 : 0);

    if (score > bestScore) {
      const hasUsableLabel = label !== '' && label.length <= MAX_LABEL_LENGTH;
      best = { url: url.href, label: hasUsableLabel ? label : 'Open link', host: url.host };
      bestScore = score;
    }
  }
  return best;
}

function parseUrl(value: string): URL | null {
  const trimmed = value.replace(/(?<![.,;:!?])[.,;:!?]+$/, '');
  return URL.canParse(trimmed) ? new URL(trimmed) : null;
}

/** The rest of the link's own line, plus the line of text above it. */
function textAround(text: string, start: number, length: number): string {
  const end = start + length;
  const linesBefore = text.slice(Math.max(0, start - CONTEXT_LENGTH), start).split('\n');
  const before = linesBefore.filter((line) => line.trim() !== '').slice(-2);
  const after = text.slice(end, end + CONTEXT_LENGTH).split('\n', 1)[0];
  return [...before, after].join(' ').replace(/https?:\/\/\S+/g, ' ');
}
