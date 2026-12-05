import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { ResultCard } from '@/components/common/result-card'
import type { Id, QuizAttempt, StartAttemptInput } from '@/types/api'
import { useAnswerQuestion, useFinishAttempt, useQuestions, useQuiz, useQuizProgress, useStartAttempt } from '../api'
import { QuizSession } from '../components/quiz-session'
import { QuizSetup } from '../components/quiz-setup'
import { readShufflePrefs } from '../quiz-prefs'
import { answersFromRecords, sessionQuestions, type Answer } from '../use-quiz-session'

const BACK = { to: '/quizzes', label: 'Bộ câu hỏi' }

/**
 * 'auto' resumes the unfinished attempt (or shows the start screen when there is none);
 * 'setup' forces the start screen; 'result' / 'review' show an attempt that was just finished.
 */
type View = { kind: 'auto' } | { kind: 'setup' } | { kind: 'result' | 'review'; attempt: QuizAttempt; answers: Record<Id, Answer> }

export default function QuizStudyPage() {
  const { id = '' } = useParams()
  const quiz = useQuiz(id)
  const questionsQuery = useQuestions(id)
  const progress = useQuizProgress(id)
  const start = useStartAttempt(id)
  const answerQuestion = useAnswerQuestion()
  const finish = useFinishAttempt(id)
  const [view, setView] = useState<View>({ kind: 'auto' })

  if (questionsQuery.isPending || progress.isPending) return <PageSkeleton cards={1} />

  const title = quiz.data?.title ?? 'Bộ câu hỏi'
  const questions = questionsQuery.data ?? []
  const error = questionsQuery.error ?? progress.error

  if (error || !questions.length) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
        <PageHeader back={BACK} title={title} />
        <ErrorAlert error={error} />
        {!error && (
          <EmptyState title="Bộ này chưa có câu hỏi">
            <Button asChild>
              <Link to={`/quizzes/edit/${id}`}>Thêm câu hỏi</Link>
            </Button>
          </EmptyState>
        )}
      </div>
    )
  }

  // Latest result per question, with the attempt just finished on top (the refetch may still be running).
  const lastResults: Record<string, boolean> = { ...progress.data?.last_results }
  if (view.kind === 'result' || view.kind === 'review') {
    for (const [qid, a] of Object.entries(view.answers)) lastResults[qid] = a.isCorrect
  }
  const current = questions.filter((q) => String(q.id) in lastResults)
  const correct = current.filter((q) => lastResults[String(q.id)]).length
  const wrong = current.length - correct

  const begin = (input: StartAttemptInput) =>
    start.mutate(input, {
      onSuccess: () => setView({ kind: 'auto' }),
      onError: (err) => toast.error(`Không bắt đầu được: ${err.message}`),
    })

  const saveAnswer = (attemptId: Id) => (questionId: Id, selected: number[]) =>
    answerQuestion.mutateAsync({ attemptId, questionId, selected }).catch((err: Error) => {
      toast.error(`Chưa lưu được câu trả lời: ${err.message}`)
      throw err
    })

  if (view.kind === 'result') {
    const total = view.attempt.question_ids.length
    const score = Object.values(view.answers).filter((a) => a.isCorrect).length
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
        <PageHeader back={BACK} title={title} />
        <ResultCard score={score} total={total}>
          {wrong > 0 && (
            <Button disabled={start.isPending} onClick={() => begin({ mode: 'wrong', ...readShufflePrefs() })}>
              <RotateCcw />
              Ôn {wrong} câu sai
            </Button>
          )}
          <Button variant={wrong > 0 ? 'outline' : 'default'} onClick={() => setView({ kind: 'setup' })}>
            Làm lại
          </Button>
          <Button variant="outline" onClick={() => setView({ ...view, kind: 'review' })}>
            Xem lại bài làm
          </Button>
        </ResultCard>
      </div>
    )
  }

  if (view.kind === 'review') {
    return (
      <QuizSession
        key={`review-${view.attempt.id}`}
        items={sessionQuestions(view.attempt, questions)}
        initialAnswers={view.answers}
        back={BACK}
        title={title}
        onFinish={() => setView({ ...view, kind: 'result' })}
      />
    )
  }

  const attempt = view.kind === 'auto' ? progress.data?.attempt : null
  const items = attempt ? sessionQuestions(attempt, questions) : []

  if (!attempt || !items.length) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
        <PageHeader back={BACK} title={title} description={`${questions.length} câu hỏi`} />
        <QuizSetup total={questions.length} correct={correct} wrong={wrong} pending={start.isPending} onStart={begin} />
      </div>
    )
  }

  return (
    <QuizSession
      key={attempt.id}
      items={items}
      initialAnswers={answersFromRecords(attempt.answers)}
      back={BACK}
      title={attempt.mode === 'wrong' ? `${title} · câu sai` : title}
      actions={
        <Button variant="ghost" size="sm" onClick={() => setView({ kind: 'setup' })}>
          <RotateCcw />
          Bắt đầu lại
        </Button>
      }
      onAnswer={saveAnswer(attempt.id)}
      onFinish={(answers) => {
        setView({ kind: 'result', attempt, answers })
        finish.mutate(attempt.id, { onError: (err) => toast.error(`Chưa lưu được kết quả: ${err.message}`) })
      }}
    />
  )
}
