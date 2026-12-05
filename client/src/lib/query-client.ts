import { QueryClient, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { ApiError } from './api-client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      // Retry network hiccups once, but not 4xx answers (bad input, missing password, not found).
      retry: (failureCount, error) => failureCount < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

/** A mutation that refetches the given queries once it succeeds. */
export function useInvalidatingMutation<TData, TVars>(
  mutationFn: (vars: TVars) => Promise<TData>,
  invalidates: (vars: TVars) => QueryKey[],
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (_data, vars) => Promise.all(invalidates(vars).map((queryKey) => qc.invalidateQueries({ queryKey }))),
  })
}
