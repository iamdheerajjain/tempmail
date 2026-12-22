import { describe, expect, it } from 'vitest';
import { ApiException } from '../common/api-exception.js';
import { readGoogleError, toApiException } from './google-error.js';

describe('readGoogleError', () => {
  it('extracts string error reasons from OAuth responses', () => {
    expect(readGoogleError({ response: { status: 400, data: { error: 'invalid_grant' } } })).toEqual({
      status: 400,
      reason: 'invalid_grant',
    });
  });

  it('extracts structured Gmail API error reasons', () => {
    expect(
      readGoogleError({
        response: { status: 403, data: { error: { errors: [{ reason: 'accessNotConfigured' }] } } },
      }),
    ).toEqual({
      status: 403,
      reason: 'accessNotConfigured',
    });
  });

  it('handles unknown error shapes safely', () => {
    expect(readGoogleError(null)).toEqual({ status: undefined, reason: undefined });
  });
});

describe('toApiException', () => {
  it('returns existing ApiException unchanged', () => {
    const existing = new ApiException(409, 'NOT_CONNECTED', 'Connect first.');
    expect(toApiException(existing)).toBe(existing);
  });

  it('maps invalid_grant to RECONNECT_REQUIRED', () => {
    const err = toApiException({ response: { status: 400, data: { error: 'invalid_grant' } } });
    expect(err.getStatus()).toBe(409);
    expect(err.code).toBe('RECONNECT_REQUIRED');
  });

  it('maps accessNotConfigured to GMAIL_API_DISABLED', () => {
    const err = toApiException({
      response: { status: 403, data: { error: { errors: [{ reason: 'accessNotConfigured' }] } } },
    });
    expect(err.getStatus()).toBe(502);
    expect(err.code).toBe('GMAIL_API_DISABLED');
  });

  it('maps rate limits to GMAIL_BUSY', () => {
    const err = toApiException({ response: { status: 429, data: {} } });
    expect(err.getStatus()).toBe(503);
    expect(err.code).toBe('GMAIL_BUSY');
  });

  it('maps other errors to GMAIL_UNAVAILABLE', () => {
    const err = toApiException(new Error('network down'));
    expect(err.getStatus()).toBe(502);
    expect(err.code).toBe('GMAIL_UNAVAILABLE');
  });
});
