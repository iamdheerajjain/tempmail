const MIN_SCORE = 4;
const MAX_SUBJECT_LENGTH = 1_000;
const MAX_TEXT_LENGTH = 20_000;

const URLS_AND_EMAILS = /https?:\/\/\S+|(?<!\S)[^\s@]+@\S+/g;

// Words that usually sit next to a login code.
const STRONG_HINT = /\b(?:code|passcode|otp|pin|one[- ]time|c[oó]digo|codice)\b/i;
const WEAK_HINT = /\b(?:verify|verification|confirm|authenticat\w*|2fa|two[- ]factor|(?:log|sign)[ -]?in)\b/i;
// "Zip code", "promo code" and the like are not login codes.
const OTHER_CODES =
  /\b(?:zip|postal|post|promo|discount|coupon|voucher|gift|referral|country|area|qr|bar|source|error|dress|sort)[ -]?codes?\b/gi;
const MARKETING = /\b(?:checkout|coupon|discount|promo|voucher|gift card)\b|% ?off/i;

// Matches 482913, 123-456, 1 2 3 4 5 6, G-482913, XK4-92B and 8F3K2A,
// but not parts of prices, dates, phone numbers, IP addresses or longer numbers.
const CANDIDATES =
  /(?<![\w.,/$€£₹#+-]|\d[ :])(?:G-\d{6}|\d{3}[ -]\d{3}|\d(?: \d){3,7}|\d{4,8}|(?=[A-Z-]*\d)[A-Z0-9]{3,4}-[A-Z0-9]{3,4}|(?=[A-Z]*\d)(?=\d*[A-Z])[A-Z0-9]{5,8})(?![\w/-]|[.,:]\w| ?\d)/g;

const NOT_A_CODE_BEFORE =
  /\b(?:(?:order|invoice|ticket|case|ref|reference|tracking|transaction|booking)(?: (?:id|no|number))?|(?:account|card) (?:no|number)|id|suite|room|floor|rs|inr|usd|ending (?:in|with)|copyright)[\s.:#-]*$/i;
const NOT_A_CODE_AFTER =
  /^\s*(?:%|(?:seconds?|minutes?|mins?|hours?|days?|years?|characters?|digits?|usd|inr|rupees|dollars)\b)/i;

interface Candidate {
  value: string;
  score: number;
}

/** Returns the most likely verification code, or null if nothing looks like one. */
export function extractCode(subject: string, text: string): string | null {
  const shortSubject = subject.slice(0, MAX_SUBJECT_LENGTH);
  const subjectHint = hintStrength(shortSubject);
  const candidates = [
    ...findCandidates([shortSubject], 0).map(({ value, score }) => ({ value, score: score + 2 })),
    ...findCandidates(splitIntoUnits(text), subjectHint),
  ].filter(({ score }) => score >= MIN_SCORE);

  // The first of equal scores wins, because real codes come before footers.
  return (
    candidates.reduce<Candidate | null>(
      (best, candidate) => (best && best.score >= candidate.score ? best : candidate),
      null,
    )?.value ?? null
  );
}

/** Splits text into lines and sentences, so a hint only counts for the numbers near it. */
function splitIntoUnits(text: string): string[] {
  return text
    .replace(URLS_AND_EMAILS, ' ')
    .slice(0, MAX_TEXT_LENGTH)
    // Some emails put each digit in its own box, which arrives as one digit per line.
    .replace(/^\d(?:\s+\d){3,7}$/gm, (digits) => digits.replace(/\s+/g, ' '))
    .split(/\n+|(?<=(?:\w{3}|\d)[.!?])\s+/)
    .map((unit) => unit.trim())
    .filter((unit) => unit !== '');
}

function hintStrength(text: string): 0 | 1 | 2 {
  if (MARKETING.test(text)) return 0;
  const cleaned = text.replace(OTHER_CODES, ' ');
  if (STRONG_HINT.test(cleaned)) return 2;
  return WEAK_HINT.test(cleaned) ? 1 : 0;
}

function findCandidates(units: string[], subjectHint: number): Candidate[] {
  return units.flatMap((unit, index) => {
    const previous = units[index - 1] ?? '';
    const next = units[index + 1] ?? '';
    // "Your code is" at the end of one line continues on the next.
    const continues = previous !== '' && !/[.!?]$/.test(previous);

    return [...unit.matchAll(CANDIDATES)].flatMap((match) => {
      const before = unit.slice(0, match.index);
      const after = unit.slice(match.index + match[0].length);
      const isAlone = !/[\p{L}\d]/u.test(before + after);
      const isFirst = !/[\p{L}\d]/u.test(before);
      const label = isFirst && continues ? `${previous} ${before}` : before;
      if (isSomethingElse(match[0], label, after, unit)) return [];

      let nearbyHint = 0;
      if (isAlone) nearbyHint = Math.max(hintStrength(previous), hintStrength(next), subjectHint);
      else if (continues) nearbyHint = hintStrength(previous);

      const context = Math.max([0, 2, 4][hintStrength(unit)], [0, 1, 3][nearbyHint]);
      if (context === 0) return [];

      const value = normalize(match[0]);
      const isDigits = /^\d+$/.test(value);
      const isSixDigits = isDigits && value.length === 6;
      return [{ value, score: context + (isAlone ? 3 : 0) + (isDigits ? 1 : 0) + (isSixDigits ? 2 : 0) }];
    });
  });
}

function isSomethingElse(candidate: string, before: string, after: string, unit: string): boolean {
  if (NOT_A_CODE_BEFORE.test(before) || NOT_A_CODE_AFTER.test(after)) return true;
  // Indian postal codes are also called PIN codes: "Bengaluru, PIN - 560001".
  const isPostalPin = /\bpin(?:[ -]?code)?[\s.:-]*$/i.test(before) && !/\byour\b/i.test(before) && !WEAK_HINT.test(unit);
  const isCopyrightYear = /^(?:19|20)\d\d$/.test(candidate) && /©|\(c\)|copyright/i.test(unit);
  return isPostalPin || isCopyrightYear;
}

/** "123-456" and "1 2 3 4 5 6" become plain digits. Google's "G-" prefix is not part of the code. */
function normalize(candidate: string): string {
  const value = candidate.replace(/^G-(?=\d{6}$)/, '');
  return /^[\d -]+$/.test(value) ? value.replace(/\D/g, '') : value;
}
