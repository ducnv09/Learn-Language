import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import { queryClient } from '@/lib/query-client'
import { prefetchDeck } from '@/features/flashcards/api'
import type { Exercise, Id } from '@/types/api'

export const exerciseKeys = {
  byDeck: (deckId: Id | string) => ['exercises', String(deckId)] as const,
}

const fetchExercises = (deckId: Id | string) => api.get<Exercise[]>(`/exercises/deck/${deckId}`)

export const useExercises = (deckId: Id | string) =>
  useQuery({ queryKey: exerciseKeys.byDeck(deckId), queryFn: () => fetchExercises(deckId) })

export function prefetchExercise(deckId: Id | string) {
  prefetchDeck(deckId)
  void queryClient.prefetchQuery({ queryKey: exerciseKeys.byDeck(deckId), queryFn: () => fetchExercises(deckId) })
}
