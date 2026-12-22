import { describe, expect, it } from 'vitest';
import { decryptTokenCookie, encryptTokenCookie, readCookieValue } from './token-cookie.js';

const SECRET = 'test-session-secret-with-enough-length';

describe('token-cookie', () => {
  it('round-trips an encrypted token', () => {
    const token = { refreshToken: '1//refresh-token', emailAddress: 'temp@gmail.com' };
    const encrypted = encryptTokenCookie(token, SECRET);

    expect(encrypted).not.toContain('refresh-token');
    expect(decryptTokenCookie(encrypted, SECRET)).toEqual(token);
  });

  it('returns null when tampered or wrong secret', () => {
    const encrypted = encryptTokenCookie({ refreshToken: 'abc', emailAddress: 'temp@gmail.com' }, SECRET);
    expect(decryptTokenCookie(encrypted, 'wrong-secret-value-12345')).toBeNull();
    expect(decryptTokenCookie(`${encrypted}tamper`, SECRET)).toBeNull();
    expect(decryptTokenCookie(undefined, SECRET)).toBeNull();
  });

  it('reads a cookie by name from Cookie header', () => {
    const header = 'foo=bar; temp_inbox_session=abc%3D123; other=1';
    expect(readCookieValue(header, 'temp_inbox_session')).toBe('abc=123');
    expect(readCookieValue(header, 'missing')).toBeUndefined();
  });
});
