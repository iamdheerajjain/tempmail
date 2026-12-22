import { describe, expect, it } from 'vitest';
import { matchesSearch } from './matchesSearch';

describe('matchesSearch', () => {
  it('matches everything when search is empty or whitespace', () => {
    expect(matchesSearch('', ['Acme', 'Code'])).toBe(true);
    expect(matchesSearch('   ', ['Acme', null])).toBe(true);
  });

  it('ignores extra spaces and capital letters', () => {
    expect(matchesSearch('  ACME   482913 ', ['Acme Auth', 'Your code is 482913'])).toBe(true);
  });

  it('matches two words across different fields and handles null fields', () => {
    expect(matchesSearch('netflix 482913', ['Netflix', null, 'Sign in', '482913'])).toBe(true);
    expect(matchesSearch('netflix github', ['Netflix', null, 'Sign in'])).toBe(false);
  });
});
