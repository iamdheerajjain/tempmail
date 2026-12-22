import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from './client';

describe('apiRequest', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns parsed JSON on a 200 response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ connection: 'not_connected', emailAddress: null, ownDomain: null }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await apiRequest<{ connection: string }>('/status');
    expect(result.connection).toBe('not_connected');
  });

  it('returns undefined on a 204 response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    await expect(apiRequest<void>('/google/disconnect', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('throws ApiError with the API error code and message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'FORBIDDEN', message: 'Denied' } }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await expect(apiRequest('/status')).rejects.toMatchObject({
      name: 'Error',
      code: 'FORBIDDEN',
      message: 'Denied',
    });
  });

  it('throws API_OFFLINE when fetch rejects', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await apiRequest('/status').catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('API_OFFLINE');
  });
});
