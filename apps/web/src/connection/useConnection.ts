import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { StatusResponse } from '@temp-inbox/shared';
import { apiRequest } from '../api/client';

export function useStatus() {
  return useQuery({
    queryKey: ['status'],
    queryFn: ({ signal }) => apiRequest<StatusResponse>('/status', { signal }),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    // Keep trying while the API is offline, so the page recovers without a reload.
    refetchInterval: (query) => (query.state.status === 'error' ? 30_000 : false),
    retry: false,
  });
}

export function useDisconnect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<void>('/google/disconnect', { method: 'POST' }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['messages'] });
      queryClient.removeQueries({ queryKey: ['message'] });
      return queryClient.invalidateQueries({ queryKey: ['status'] });
    },
  });
}
