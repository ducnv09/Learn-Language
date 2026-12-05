import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import { queryClient, useInvalidatingMutation } from '@/lib/query-client'
import type {
  GenerateQuizResponse,
  Id,
  Question,
  QuestionInput,
  QuizAnswerRecord,
  QuizAttempt,
  QuizBank,
  QuizProgress,
  StartAttemptInput,
} from '@/types/api'

export const quizKeys = {
  all: ['quizzes'] as const,
  detail: (id: Id | string) => ['quizzes', String(id)] as const,
  questions: (id: Id | string) => ['questions', String(id)] as const,
  progress: (id: Id | string) => ['quiz-progress', String(id)] as const,
}

const fetchQuiz = (id: Id | string) => api.get<QuizBank>(`/quizzes/${id}`)
const fetchQuestions = (id: Id | string) => api.get<Question[]>(`/quizzes/${id}/questions`)

export const useQuizzes = () => useQuery({ queryKey: quizKeys.all, queryFn: () => api.get<QuizBank[]>('/quizzes') })

export const useQuiz = (id: Id | string) =>
  useQuery({
    queryKey: quizKeys.detail(id),
    queryFn: () => fetchQuiz(id),
    placeholderData: () => queryClient.getQueryData<QuizBank[]>(quizKeys.all)?.find((q) => String(q.id) === String(id)),
  })

export const useQuestions = (id: Id | string) => useQuery({ queryKey: quizKeys.questions(id), queryFn: () => fetchQuestions(id) })

export function prefetchQuiz(id: Id | string) {
  void queryClient.prefetchQuery({ queryKey: quizKeys.detail(id), queryFn: () => fetchQuiz(id) })
  void queryClient.prefetchQuery({ queryKey: quizKeys.questions(id), queryFn: () => fetchQuestions(id) })
}

export const useDeleteQuizzes = () =>
  useInvalidatingMutation((ids: Id[]) => Promise.all(ids.map((id) => api.delete(`/quizzes/${id}`))), () => [quizKeys.all])

export const useSaveQuiz = (id: Id | string) =>
  useInvalidatingMutation(
    async ({ bank, questions }: { bank: { title: string; description: string }; questions: QuestionInput[] }) => {
      await api.put(`/quizzes/${id}`, bank)
      await api.put(`/quizzes/${id}/questions`, { questions })
    },
    // Saving gives every question a new id, so the progress (answers per question) changes too.
    () => [quizKeys.all, quizKeys.detail(id), quizKeys.questions(id), quizKeys.progress(id)],
  )

export const useGenerateQuiz = () =>
  useInvalidatingMutation(
    ({ fileIds, name }: { fileIds: Id[]; name?: string }) =>
      api.post<GenerateQuizResponse>('/quizzes/process', { file_ids: fileIds, title: name || undefined }, { timeout: 300_000 }),
    () => [quizKeys.all],
  )

/**
 * Unfinished attempt to resume + each question's latest result. Not cached between visits:
 * a session starts from these answers, so they must never be an older copy.
 */
export const useQuizProgress = (id: Id | string) =>
  useQuery({ queryKey: quizKeys.progress(id), queryFn: () => api.get<QuizProgress>(`/quizzes/${id}/progress`), staleTime: 0, gcTime: 0 })

export function useStartAttempt(quizId: Id | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: StartAttemptInput) => api.post<QuizAttempt>(`/quizzes/${quizId}/attempts`, input),
    onSuccess: async (attempt) => {
      // A refetch started before (e.g. after finishing) would overwrite the new attempt with null.
      await qc.cancelQueries({ queryKey: quizKeys.progress(quizId) })
      qc.setQueryData<QuizProgress>(quizKeys.progress(quizId), (p) => ({ last_results: p?.last_results ?? {}, attempt }))
    },
  })
}

export const useAnswerQuestion = () =>
  useMutation({
    mutationFn: ({ attemptId, questionId, selected }: { attemptId: Id; questionId: Id; selected: number[] }) =>
      api.post<QuizAnswerRecord>(`/quizzes/attempts/${attemptId}/answers`, { question_id: questionId, selected }),
  })

export function useFinishAttempt(quizId: Id | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (attemptId: Id) => api.post<QuizAttempt>(`/quizzes/attempts/${attemptId}/finish`),
    onSuccess: () => qc.invalidateQueries({ queryKey: quizKeys.progress(quizId) }),
  })
}
