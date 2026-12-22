import { ApiException } from '../common/api-exception.js';

/** Picks out the useful parts of a Google client error without trusting its shape. */
export function readGoogleError(error: unknown): { status?: number; reason?: string } {
  const response = (error as { response?: { status?: number; data?: unknown } } | null)?.response;
  const details = (response?.data as { error?: unknown } | null | undefined)?.error;
  const reason =
    typeof details === 'string'
      ? details // Sign-in errors look like { "error": "invalid_grant" }.
      : (details as { errors?: { reason?: string }[] } | null | undefined)?.errors?.[0]?.reason;
  return { status: response?.status, reason };
}

export function toApiException(error: unknown): ApiException {
  if (error instanceof ApiException) return error;
  const { status, reason } = readGoogleError(error);

  if (reason === 'invalid_grant' || status === 401) {
    return new ApiException(409, 'RECONNECT_REQUIRED', 'Google ended the connection. Connect Gmail again.');
  }
  if (reason === 'accessNotConfigured') {
    return new ApiException(
      502,
      'GMAIL_API_DISABLED',
      'The Gmail API is turned off in your Google Cloud project. Turn it on, wait a few minutes and try again.',
    );
  }
  if (status === 429 || reason === 'rateLimitExceeded' || reason === 'userRateLimitExceeded') {
    return new ApiException(503, 'GMAIL_BUSY', 'Gmail is limiting requests. The inbox will try again shortly.');
  }
  return new ApiException(502, 'GMAIL_UNAVAILABLE', 'Could not reach Gmail. The inbox will keep trying.');
}
