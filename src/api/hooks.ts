import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from './client';
import type {
  CreateUserInput,
  Dashboard,
  LoadPalletInput,
  Pallet,
  Shuttle,
  StockMovement,
  UnloadPalletInput,
  UpdateUserInput,
  User,
  WarehouseState,
} from './types';

/**
 * Polling intervals. The map must reflect other sessions' changes within 5 s,
 * so it polls every 3 s (plus request time). Polling pauses while the tab is
 * hidden and refetches immediately when it regains focus.
 */
export const POLL_MS = {
  warehouse: 3_000,
  dashboard: 5_000,
  shuttle: 5_000,
} as const;

export const queryKeys = {
  warehouse: ['warehouse'] as const,
  dashboard: ['dashboard'] as const,
  movements: (limit: number) => ['movements', limit] as const,
  shuttle: ['shuttle'] as const,
  users: ['users'] as const,
};

export function useWarehouse() {
  return useQuery({
    queryKey: queryKeys.warehouse,
    queryFn: ({ signal }) => apiRequest<WarehouseState>('/api/warehouse/', { signal }),
    refetchInterval: POLL_MS.warehouse,
  });
}

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => apiRequest<Dashboard>('/api/dashboard/', { signal }),
    refetchInterval: POLL_MS.dashboard,
  });
}

export function useMovements(limit = 15) {
  return useQuery({
    queryKey: queryKeys.movements(limit),
    queryFn: ({ signal }) => apiRequest<StockMovement[]>(`/api/movements/?limit=${limit}`, { signal }),
    refetchInterval: POLL_MS.dashboard,
  });
}

export function useShuttle() {
  return useQuery({
    queryKey: queryKeys.shuttle,
    queryFn: ({ signal }) => apiRequest<Shuttle>('/api/shuttle/', { signal }),
    refetchInterval: POLL_MS.shuttle,
  });
}

function useInvalidateStock() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.warehouse }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      queryClient.invalidateQueries({ queryKey: ['movements'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.shuttle }),
    ]);
}

export function useLoadPallet() {
  const invalidate = useInvalidateStock();
  return useMutation({
    mutationFn: (input: LoadPalletInput) => apiRequest<Pallet>('/api/stock/load/', { method: 'POST', body: input }),
    // Refresh after success *and* failure: a conflict means our view is stale.
    onSettled: invalidate,
  });
}

export function useUnloadPallet() {
  const invalidate = useInvalidateStock();
  return useMutation({
    mutationFn: (input: UnloadPalletInput) =>
      apiRequest<Pallet>('/api/stock/unload/', { method: 'POST', body: input }),
    onSettled: invalidate,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: ({ signal }) => apiRequest<User[]>('/api/users/', { signal }),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => apiRequest<User>('/api/users/', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateUserInput & { id: number }) =>
      apiRequest<User>(`/api/users/${id}/`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

export function useSetUserPassword() {
  return useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      apiRequest<void>(`/api/users/${id}/set-password/`, { method: 'POST', body: { password } }),
  });
}
