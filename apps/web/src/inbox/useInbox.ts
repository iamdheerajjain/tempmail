import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MessageDetail, MessagesResponse } from '@temp-inbox/shared';
import { useEffect } from 'react';
import { ApiError, apiRequest } from '../api/client';

const POLL_INTERVAL_MS = 5_000;

const messagesQuery = queryOptions({
  queryKey: ['messages'],
  queryFn: ({ signal }) => apiRequest<MessagesResponse>('/messages', { signal }),
  // The next check is the retry. After a failure, `data` still holds the last good result.
  retry: false,
});

/**
 * Checks for mail every few seconds. Pass `true` only while the connection state is "connected".
 * The component renders again when an email is added, changed or removed, not on every check.
 * Read only the fields you need, such as `data` and `error`. Copying them all with `...` undoes this.
 */
export function useMessages(isConnected: boolean) {
  const queryClient = useQueryClient();
  const query = useQuery({
    ...messagesQuery,
    enabled: isConnected,
    refetchInterval: POLL_INTERVAL_MS,
    // While waiting for a code, the user is usually on the other site's tab.
    refetchIntervalInBackground: true,
    select: (response) => response.messages,
  });

  useEffect(() => {
    if (
      query.error instanceof ApiError &&
      (query.error.code === 'NOT_CONNECTED' || query.error.code === 'RECONNECT_REQUIRED')
    ) {
      void queryClient.invalidateQueries({ queryKey: ['status'] });
    }
  }, [query.error, queryClient]);

  return query;
}

/** The time of the last check. It changes on every check, so only use it in ConnectionBar. */
export function useLastCheck() {
  return useQuery({ ...messagesQuery, enabled: false, select: (response) => response.checkedAt });
}

export function useMessage(id: string | null) {
  return useQuery({
    queryKey: ['message', id],
    queryFn: ({ signal }) => apiRequest<MessageDetail>(`/messages/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
    staleTime: Number.POSITIVE_INFINITY, // An email never changes.
    retry: false,
  });
}
