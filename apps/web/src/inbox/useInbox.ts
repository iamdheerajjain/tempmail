import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MessageDetail, MessagesResponse } from '@temp-inbox/shared';
import { useEffect } from 'react';
import { ApiError, apiRequest } from '../api/client';

const POLL_INTERVAL_MS = 30_000;

const messagesQuery = queryOptions({
  queryKey: ['messages'],
  queryFn: ({ signal }) => apiRequest<MessagesResponse>('/messages', { signal }),
  // The next check is the retry. After a failure, `data` still holds the last good result.
  retry: false,
});

/**
 * Checks for mail every 30 seconds while the tab is visible. Pass `true` only while connected.
 * The component renders again when an email is added, changed or removed, not on every check.
 * Read only the fields you need, such as `data` and `error`. Copying them all with `...` undoes this.
 */
export function useMessages(isConnected: boolean) {
  const queryClient = useQueryClient();
  const query = useQuery({
    ...messagesQuery,
    enabled: isConnected,
    staleTime: 10_000,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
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

/** Triggers an immediate inbox check without subscribing the caller to every message update. */
export function useRefreshMessages() {
  const queryClient = useQueryClient();
  const query = useQuery({ ...messagesQuery, enabled: false, select: () => null });
  return {
    isFetching: query.isFetching,
    refresh: () => void queryClient.invalidateQueries({ queryKey: ['messages'] }),
  };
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
