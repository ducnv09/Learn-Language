import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { AnswerOption, type AnswerState } from '@/components/common/answer-option'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { FeedbackPanel } from '@/components/common/feedback-panel'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { ResultCard } from '@/components/common/result-card'
import { useQuestions, useQuiz } from '../api'
import { QuestionMap } from '../components/question-map'
import { useQuizSession } from '../use-quiz-session'

const BACK = { to: '/quizzes', label: 'Bộ câu hỏi' }

export default function QuizStudyPage() {
  const { id = '' } = useParams()
  const quiz = useQuiz(id)
  const questionsQuery = useQuestions(id)
  const questions = questionsQuery.data ?? []
  const s = useQuizSession(questions)

  // Keyboard: 1–9 pick, Enter check/next, ← → navigate. A ref keeps the listener stable.
  const session = useRef(s)
  useEffect(() => {
    session.current = s
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { question, answer, isMultiple, finished, pick, checkDraft, next, prev } = session.current
      if (!question || finished || (e.target as HTMLElement).closest('input, textarea') || e.metaKey || e.ctrlKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= Math.min(question.options.length, 9)) pick(n - 1)
      else if (e.key === 'Enter') {
        if (!answer && isMultiple) checkDraft()
        else next()
      } else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (questionsQuery.isPending) return <PageSkeleton cards={1} />

  const title = quiz.data?.title ?? 'Bộ câu hỏi'

  if (questionsQuery.error || !questions.length) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
        <PageHeader back={BACK} title={title} />
        <ErrorAlert error={questionsQuery.error} />
        {!questionsQuery.error && (
          <EmptyState title="Bộ này chưa có câu hỏi">
            <Button asChild>
              <Link to={`/quizzes/edit/${id}`}>Thêm câu hỏi</Link>
            </Button>
          </EmptyState>
        )}
      </div>
    )
  }

  if (s.finished) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
        <PageHeader back={BACK} title={title} />
        <ResultCard score={s.correctCount} total={questions.length}>
          <Button onClick={s.restart}>
            <RotateCcw />
            Làm lại từ đầu
          </Button>
          <Button variant="outline" onClick={s.review}>
            Xem lại bài làm
          </Button>
        </ResultCard>
      </div>
    )
  }

  const q = s.question!
  const { answer } = s

  const stateOf = (i: number): { state: AnswerState; tag?: string } => {
    const picked = s.selected.includes(i)
    if (!answer) return { state: picked ? 'selected' : 'idle' }
    const right = q.correct_answers.includes(i)
    if (picked && right) return { state: 'correct', tag: 'Đúng' }
    if (picked) return { state: 'wrong', tag: 'Sai' }
    if (right) return { state: 'missed', tag: 'Đáp án đúng' }
    return { state: 'idle' }
  }

  const missed = answer ? q.correct_answers.filter((c) => !answer.selected.includes(c)).length : 0
  const onlyMissed = answer && !answer.isCorrect && answer.selected.every((x) => q.correct_answers.includes(x))

  return (
    <div className="flex flex-col gap-7 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-5 lg:max-w-3xl">
        <div className="flex flex-col gap-3.5">
          <PageHeader back={BACK} title={title} actions={<span className="text-sm text-muted-foreground tabular-nums">Câu {s.index + 1} / {questions.length}</span>} />
          <Progress value={(s.answeredCount / questions.length) * 100} className="h-1.5 [&>*]:bg-brand" />
        </div>

        <section aria-labelledby="q-text" className="flex flex-col gap-5 rounded-2xl border bg-card p-6 shadow-xs sm:p-9">
          <Badge className="bg-brand-soft text-brand-ink">{s.isMultiple ? `Chọn ${q.correct_answers.length} đáp án đúng` : 'Chọn 1 đáp án'}</Badge>
          <h2 id="q-text" className="text-[clamp(20px,2.6vw,24px)] leading-snug font-medium whitespace-pre-wrap">
            {q.question_text}
          </h2>

          <div role={s.isMultiple ? 'group' : 'radiogroup'} aria-labelledby="q-text" className="flex flex-col gap-2.5">
            {q.options.map((option, i) => {
              const { state, tag } = stateOf(i)
              return (
                <AnswerOption
                  key={i}
                  index={i}
                  state={state}
                  tag={tag}
                  role={s.isMultiple ? 'checkbox' : 'radio'}
                  aria-checked={s.selected.includes(i)}
                  disabled={!!answer}
                  onClick={() => s.pick(i)}
                >
                  {option}
                </AnswerOption>
              )
            })}
          </div>

          {s.isMultiple && !answer && (
            <Button className="self-start" disabled={!s.draft.length} onClick={s.checkDraft}>
              Kiểm tra đáp án
            </Button>
          )}

          {answer && (
            <FeedbackPanel
              correct={answer.isCorrect}
              title={answer.isCorrect ? 'Chính xác.' : onlyMissed ? `Gần đúng — còn thiếu ${missed} đáp án.` : 'Chưa đúng.'}
            >
              {q.explanation || null}
            </FeedbackPanel>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" onClick={s.prev} disabled={s.index === 0}>
            <ArrowLeft />
            Câu trước
          </Button>
          <span className="hidden text-sm text-muted-foreground lg:inline">Phím 1–{Math.min(q.options.length, 9)} chọn · Enter tiếp</span>
          <Button onClick={s.next} disabled={!answer}>
            {s.index === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'}
            <ArrowRight />
          </Button>
        </div>
      </div>

      <div className="lg:w-64 lg:shrink-0">
        <QuestionMap
          questions={questions}
          answers={s.answers}
          current={s.index}
          reachable={s.reachable}
          correctCount={s.correctCount}
          onJump={s.goTo}
        />
      </div>
    </div>
  )
}
