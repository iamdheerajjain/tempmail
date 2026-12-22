import { describe, expect, it } from 'vitest';
import { extractCode } from './extract-code.js';

const cases: [name: string, subject: string, text: string, expected: string | null][] = [
  ['code in the subject', '482913 is your Acme code', 'Enter it on the sign-in page.', '482913'],
  [
    'code on its own line, address in the footer',
    'Your Acme verification code',
    'Hi John,\n\nUse the code below to sign in:\n\n482913\n\nThis code expires in 10 minutes.\n\nAcme Inc, 1200 Market Street, San Francisco, CA 94103',
    '482913',
  ],
  ['four-digit code in a sentence', 'Acme', 'Your OTP is 4821. It is valid for 10 minutes.', '4821'],
  ['code split with a space', 'Security code', 'Your code is 123 456', '123456'],
  ['code split with a hyphen', 'Security code', 'Your code: 123-456', '123456'],
  ['Google style', 'Google', 'G-482913 is your Google verification code.', '482913'],
  ['letters and digits', 'Log in to Acme', 'Your login code is 8F3K2A', '8F3K2A'],
  ['letters and digits before a footer', 'Acme', 'Your code is 8F3K2A\nAcme Inc\n1200 Market Street', '8F3K2A'],
  ['hyphenated letters and digits', 'Acme confirmation code: XK4-92B', '', 'XK4-92B'],
  ['digits in separate boxes', 'Verify', 'Enter this code:\n\n4 8 2 9 1 3', '482913'],
  ['one digit per line', 'Verify', 'Enter this code:\n\n4\n8\n2\n9\n1\n3\n\nThanks', '482913'],
  ['sentence broken across lines', 'Acme', 'Your verification code for Acme is\n482913 and it expires soon.', '482913'],
  ['code after the word account', 'Acme', 'Use this code to verify your account: 482913', '482913'],
  ['PIN code with "your"', 'Acme', 'Your PIN code is: 4821', '4821'],
  ['code that looks like a year', 'Acme', 'Your code is 2019', '2019'],
  ['code plus an Indian postal PIN', 'Welcome', 'Your code is 482913.\n\nAcme, Bengaluru, PIN - 560001', '482913'],
  ['Indian postal PIN only', 'Verify your email', 'Acme, Bengaluru, PIN - 560001', null],
  ['receipt', 'Your receipt', 'Order number: 48213344\nTotal: $1499.00\n© 2026 Acme', null],
  ['order number on the next line', 'Confirm your order', 'Order number\n\n48213344', null],
  [
    'verification link only',
    'Verify your email',
    'Select the button to verify your email.\n\nVerify email [https://acme.example/verify?token=123456]\n\nAcme Inc, 1200 Market Street',
    null,
  ],
  ['promo code', 'Get 20% off', 'Use code SAVE20 at checkout.', null],
  ['zip code', 'Delivery', 'Enter your zip code 94103', null],
  ['phone number', 'Call us', 'To confirm, call 1800 123 4567.', null],
  ['IP address and date', 'Sign in', 'New sign-in from 2405:201:4821:99::1 at 10:45 on 22/12/2026.', null],
];

describe('extractCode', () => {
  it.each(cases)('%s', (_name, subject, text, expected) => {
    expect(extractCode(subject, text)).toBe(expected);
  });

  it('stays fast on text made to slow it down', () => {
    const started = performance.now();
    for (const piece of ['a', '@', '1 ', 'code 4821 ; ', 'order :', 'http://']) {
      extractCode(piece.repeat(100_000), piece.repeat(100_000));
    }
    expect(performance.now() - started).toBeLessThan(3_000);
  });
});
