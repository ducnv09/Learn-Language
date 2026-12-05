import { QueryClient, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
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
