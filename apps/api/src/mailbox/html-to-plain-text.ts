import { compile } from 'html-to-text';

// Codes and links are near the top, so only the first part of a very long email needs reading.
const MAX_HTML_LENGTH = 200_000;
// Far deeper than any real email. Without a limit, a hostile one crashes the converter.
const MAX_DEPTH = 500;
const EMBEDDED_IMAGES = /data:image\/[^"')\s>]+/gi;

const convert = compile({
  wordwrap: false,
  limits: { maxDepth: MAX_DEPTH },
  selectors: [
    { selector: 'a', options: { hideLinkHrefIfSameAsText: true } },
    { selector: 'img', format: 'skip' },
    { selector: 'tr', format: 'block' },
    { selector: 'td', format: 'inlineSurround', options: { prefix: ' ', suffix: ' ' } },
    { selector: 'th', format: 'inlineSurround', options: { prefix: ' ', suffix: ' ' } },
    // Headings are uppercased by default, which would change codes such as "aB3xK9".
    ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((selector) => ({ selector, options: { uppercase: false } })),
  ],
});

/** Links come out as: Button text [https://example.com/...] */
export function htmlToPlainText(html: string): string {
  return tidyText(convert(html.replace(EMBEDDED_IMAGES, '').slice(0, MAX_HTML_LENGTH)));
}

/** Removes the invisible filler characters that emails use, and extra blank space. */
export function tidyText(text: string): string {
  return text
    .replace(/[\u00AD\u034F\u061C\u200B-\u200F\u2060\uFEFF]/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
