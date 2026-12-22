import type { ApiErrorCode, ApiErrorResponse } from '@temp-inbox/shared';

export class ApiError extends Error {
  readonly code: ApiErrorCode | 'API_OFFLINE';

  constructor(code: ApiErrorCode | 'API_OFFLINE', message: string) {
    super(message);
    this.code = code;
  }
}

const OFFLINE_MESSAGE = 'The Temp Inbox API is not running. Start it, and this page will reconnect by itself.';

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new ApiError('API_OFFLINE', OFFLINE_MESSAGE);
  }
  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body as T;

  // While the API is down, the Vite proxy answers with an error that is not in the API's format.
  const problem = (body as ApiErrorResponse | null)?.error;
  throw new ApiError(problem?.code ?? 'API_OFFLINE', problem?.message ?? OFFLINE_MESSAGE);
}
