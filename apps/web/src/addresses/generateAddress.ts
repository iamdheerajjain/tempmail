export type AddressType = 'dots' | 'tag' | 'domain';

// No i, l, o, 0 or 1, so an address is easy to read out or retype.
const RANDOM_CHARACTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
// Fewer dots look more like a normal address, and some sites distrust many dots.
const PREFERRED_DOT_COUNTS = [1, 2, 3];
const MAX_SLUG_LENGTH = 20;

/** Dots only make no difference on consumer Gmail. On other domains they are real characters. */
export function supportsDots(emailAddress: string): boolean {
  return /@(?:gmail|googlemail)\.com$/i.test(emailAddress);
}

/** The part of a Gmail address that identifies the account: no dots and no +tag. */
export function gmailUsername(emailAddress: string): string {
  return emailAddress.toLowerCase().split('@')[0].split('+')[0].replaceAll('.', '');
}

/** Every way to put exactly `dotCount` dots between the characters of `username`. */
export function dotVariations(username: string, dotCount: number): string[] {
  if (dotCount === 0) return [username];
  const variations: string[] = [];
  for (let position = 1; position <= username.length - dotCount; position++) {
    for (const rest of dotVariations(username.slice(position), dotCount - 1)) {
      variations.push(`${username.slice(0, position)}.${rest}`);
    }
  }
  return variations;
}

/** Returns null when every variation has been used. */
export function generateDotAddress(emailAddress: string, usedAddresses: Iterable<string>): string | null {
  const username = gmailUsername(emailAddress);
  const used = new Set([...usedAddresses, emailAddress.toLowerCase()]);
  const unused = (dotCount: number) =>
    dotVariations(username, dotCount)
      .map((name) => `${name}@gmail.com`)
      .filter((address) => !used.has(address));

  const preferred = PREFERRED_DOT_COUNTS.flatMap(unused);
  if (preferred.length > 0) return pickRandom(preferred);

  for (let dotCount = PREFERRED_DOT_COUNTS.length + 1; dotCount < username.length; dotCount++) {
    const remaining = unused(dotCount);
    if (remaining.length > 0) return pickRandom(remaining);
  }
  return null;
}

export function generateTagAddress(emailAddress: string, label: string): string {
  const [name, domain] = emailAddress.toLowerCase().split('@');
  const tag = [toSlug(label), randomText(4)].filter(Boolean).join('-');
  return `${name}+${tag}@${domain}`;
}

export function generateDomainAddress(domain: string, label: string): string {
  return `${toSlug(label) || 'mail'}-${randomText(5)}@${domain}`;
}

/** "https://www.Shop Name.com" becomes "shop-name-com". */
export function toSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^-+|-+$/g, '');
}

function randomIndex(length: number): number {
  return Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * length);
}

function pickRandom<T>(items: T[]): T {
  return items[randomIndex(items.length)];
}

function randomText(length: number): string {
  return Array.from({ length }, () => RANDOM_CHARACTERS[randomIndex(RANDOM_CHARACTERS.length)]).join('');
}
