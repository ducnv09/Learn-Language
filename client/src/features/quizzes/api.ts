import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import { queryClient, useInvalidatingMutation } from '@/lib/query-client'
import type { GenerateQuizResponse, Id, Question, QuestionInput, QuizBank } from '@/types/api'

export const quizKeys = {
  all: ['quizzes'] as const,
  detail: (id: Id | string) => ['quizzes', String(id)] as const,
  questions: (id: Id | string) => ['questions', String(id)] as const,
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
    () => [quizKeys.all, quizKeys.detail(id), quizKeys.questions(id)],
  )

export const useGenerateQuiz = () =>
  useInvalidatingMutation(
    ({ fileIds, name }: { fileIds: Id[]; name?: string }) =>
      api.post<GenerateQuizResponse>('/quizzes/process', { file_ids: fileIds, title: name || undefined }, { timeout: 300_000 }),
    () => [quizKeys.all],
  )
