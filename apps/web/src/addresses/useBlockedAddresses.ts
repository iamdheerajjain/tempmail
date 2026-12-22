import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BlockedAddressesResponse } from '@temp-inbox/shared';
import { apiRequest } from '../api/client';

export function useBlockedAddresses(enabled: boolean) {
  return useQuery({
    queryKey: ['blocked-addresses'],
    queryFn: ({ signal }) => apiRequest<BlockedAddressesResponse>('/blocked-addresses', { signal }),
    enabled,
    retry: false,
    select: (response) => response.addresses,
  });
}

export function useBlockAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (address: string) =>
      apiRequest<void>(`/blocked-addresses/${encodeURIComponent(address)}`, { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['blocked-addresses'] }),
  });
}

export function useUnblockAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (address: string) =>
      apiRequest<void>(`/blocked-addresses/${encodeURIComponent(address)}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['blocked-addresses'] }),
  });
}
