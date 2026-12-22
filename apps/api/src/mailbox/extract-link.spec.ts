import { describe, expect, it } from 'vitest';
import { extractLink } from './extract-link.js';

describe('extractLink', () => {
  it('picks the verification link above an unsubscribe link', () => {
    const text = [
      'Verify email [https://acme.example/v/abc123]',
      '',
      'Unsubscribe [https://acme.example/unsubscribe]',
    ].join('\n');

    expect(extractLink(text)).toEqual({
      url: 'https://acme.example/v/abc123',
      label: 'Verify email',
      host: 'acme.example',
    });
  });

  it('keeps tracking redirect URLs when the button label is an action', () => {
    const text = 'Confirm your account [https://u1.mail.example/ls/click?upn=abc]';
    expect(extractLink(text)).toEqual({
      url: 'https://u1.mail.example/ls/click?upn=abc',
      label: 'Confirm your account',
      host: 'u1.mail.example',
    });
  });

  it('extracts a bare URL with surrounding context and strips trailing punctuation', () => {
    const text = 'Please verify your email by opening this link:\nhttps://acme.example/x/8a7b.';
    expect(extractLink(text)).toEqual({
      url: 'https://acme.example/x/8a7b',
      label: 'Open link',
      host: 'acme.example',
    });
  });

  it('returns null for non-action links', () => {
    expect(extractLink('Read our blog [https://acme.example/blog/1]')).toBeNull();
  });

  it('returns null for view-in-browser links', () => {
    expect(extractLink('View in browser [https://acme.example/view?token=1]')).toBeNull();
  });

  it('stays fast on hostile input', () => {
    const started = performance.now();
    extractLink('a '.repeat(100_000));
    extractLink('[http://a'.repeat(100_000));
    extractLink(`https://acme.example/${'!'.repeat(100_000)}`);
    expect(performance.now() - started).toBeLessThan(1_000);
  });
});
