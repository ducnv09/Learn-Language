import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import { queryClient, useInvalidatingMutation } from '@/lib/query-client'
import type { Deck, Id } from '@/types/api'

export const deckKeys = {
  all: ['decks'] as const,
  detail: (id: Id | string) => ['decks', String(id)] as const,
}

export const fetchDeck = (id: Id | string) => api.get<Deck>(`/decks/${id}`)

export const useDecks = () => useQuery({ queryKey: deckKeys.all, queryFn: () => api.get<Deck[]>('/decks') })

export const useDeck = (id: Id | string) =>
  useQuery({
    queryKey: deckKeys.detail(id),
    queryFn: () => fetchDeck(id),
    // Show the list entry instantly while the full record loads.
    placeholderData: () => queryClient.getQueryData<Deck[]>(deckKeys.all)?.find((d) => String(d.id) === String(id)),
  })

export const useCreateDeck = () =>
  useInvalidatingMutation((data: { name: string; description?: string }) => api.post<Deck>('/decks', data), () => [deckKeys.all])

export const useUpdateDeck = () =>
  useInvalidatingMutation(
    ({ id, ...data }: { id: Id; name?: string; description?: string | null }) => api.put<Deck>(`/decks/${id}`, data),
    ({ id }) => [deckKeys.all, deckKeys.detail(id)],
  )

export const useDeleteDecks = () =>
  useInvalidatingMutation(
    (ids: Id[]) => (ids.length === 1 ? api.delete(`/decks/${ids[0]}`) : api.post('/decks/bulk-delete', { ids })),
    () => [deckKeys.all],
  )
