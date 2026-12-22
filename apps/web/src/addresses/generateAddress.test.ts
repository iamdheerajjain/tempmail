import { describe, expect, it } from 'vitest';
import { dotVariations, generateDotAddress, supportsDots, toSlug } from './generateAddress';

describe('dotVariations', () => {
  it('generates 1-dot and 3-dot variations for a 4-letter username', () => {
    expect(dotVariations('abcd', 1)).toEqual(['a.bcd', 'ab.cd', 'abc.d']);
    expect(dotVariations('abcd', 3)).toEqual(['a.b.c.d']);
  });

  it('produces 231 variations with 1 to 3 dots for a 12-letter username', () => {
    const count =
      dotVariations('johndoesmith', 1).length +
      dotVariations('johndoesmith', 2).length +
      dotVariations('johndoesmith', 3).length;
    expect(count).toBe(231);
  });
});

describe('generateDotAddress', () => {
  it('returns 7 unique addresses for a 4-letter username then null', () => {
    const used: string[] = [];
    for (let i = 0; i < 7; i++) {
      const next = generateDotAddress('abcd@gmail.com', used);
      expect(next).not.toBeNull();
      expect(used).not.toContain(next);

      const local = (next as string).split('@')[0];
      expect(local.startsWith('.')).toBe(false);
      expect(local.endsWith('.')).toBe(false);
      expect(local.includes('..')).toBe(false);
      expect(local.replaceAll('.', '')).toBe('abcd');

      used.push(next as string);
    }

    expect(generateDotAddress('abcd@gmail.com', used)).toBeNull();
  });
});

describe('toSlug', () => {
  it('handles empty labels, accents, symbols only, and pasted URLs', () => {
    expect(toSlug('')).toBe('');
    expect(toSlug('Café Crème')).toBe('cafe-creme');
    expect(toSlug('!!!@@@###')).toBe('');
    expect(toSlug('https://www.Shop Name.com/login')).toBe('shop-name-com-login');
  });
});

describe('supportsDots', () => {
  it('is true for gmail/googlemail and false for custom domains', () => {
    expect(supportsDots('me@gmail.com')).toBe(true);
    expect(supportsDots('me@googlemail.com')).toBe(true);
    expect(supportsDots('me@example.com')).toBe(false);
  });
});
