import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import { queryClient, useInvalidatingMutation } from '@/lib/query-client'
import { deckKeys, fetchDeck } from '@/features/decks/api'
import type { Flashcard, FlashcardInput, Id, ReviewCounts, ReviewItem, ReviewRateResult, ReviewRating } from '@/types/api'

export const flashcardKeys = {
  byDeck: (deckId: Id | string) => ['flashcards', String(deckId)] as const,
}

const fetchFlashcards = (deckId: Id | string) => api.get<Flashcard[]>(`/flashcards/deck/${deckId}`)

export const useFlashcards = (deckId: Id | string) =>
  useQuery({ queryKey: flashcardKeys.byDeck(deckId), queryFn: () => fetchFlashcards(deckId) })

/** Warm the cache when the user is about to open a deck (hover / focus). */
export function prefetchDeck(deckId: Id | string) {
  void queryClient.prefetchQuery({ queryKey: deckKeys.detail(deckId), queryFn: () => fetchDeck(deckId) })
  void queryClient.prefetchQuery({ queryKey: flashcardKeys.byDeck(deckId), queryFn: () => fetchFlashcards(deckId) })
}

export const useSaveFlashcard = (deckId: Id | string) =>
  useInvalidatingMutation(
    ({ id, ...card }: FlashcardInput & { id?: Id }) =>
      id ? api.put<Flashcard>(`/flashcards/${id}`, card) : api.post<Flashcard>('/flashcards', { ...card, deck_id: Number(deckId) }),
    () => [flashcardKeys.byDeck(deckId), deckKeys.all],
  )

export const useDeleteFlashcards = (deckId: Id | string) =>
  useInvalidatingMutation(
    (ids: Id[]) => (ids.length === 1 ? api.delete(`/flashcards/${ids[0]}`) : api.post('/flashcards/bulk-delete', { ids })),
    () => [flashcardKeys.byDeck(deckId), deckKeys.all],
  )

export const reviewKeys = {
  // Nested under ['decks'] on purpose: anything that invalidates the deck list (adding, deleting
  // or generating cards) also refreshes the due counts.
  counts: [...deckKeys.all, 'review-counts'] as const,
  queue: (deckId?: Id | string) => ['review-queue', deckId ? String(deckId) : 'all'] as const,
}

/** Cards due today, overall and per deck. One request shared by the dashboard and every deck card. */
export const useReviewCounts = () => useQuery({ queryKey: reviewKeys.counts, queryFn: () => api.get<ReviewCounts>('/reviews/counts') })

/** Study queue, fetched fresh each time a review session opens. */
export const useReviewQueue = (deckId?: Id | string) =>
  useQuery({
    queryKey: reviewKeys.queue(deckId),
    queryFn: () => api.get<ReviewItem[]>(deckId ? `/reviews/due?deck_id=${deckId}` : '/reviews/due'),
    staleTime: 0,
    gcTime: 0,
  })

export function useRateCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, rating }: { id: Id; rating: ReviewRating }) => api.post<ReviewRateResult>(`/reviews/${id}`, { rating }),
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewKeys.counts }),
  })
}
