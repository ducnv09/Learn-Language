import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { AnswerOption, type AnswerState } from '@/components/common/answer-option'
import { FeedbackPanel } from '@/components/common/feedback-panel'
import { PageHeader } from '@/components/common/page-header'
import type { Id, QuizAnswerRecord } from '@/types/api'
import { useQuizSession, type Answer, type SessionQuestion } from '../use-quiz-session'
import { QuestionMap } from './question-map'

interface QuizSessionProps {
  items: SessionQuestion[]
  initialAnswers: Record<Id, Answer>
  back: { to: string; label: string }
  title: string
  /** Extra header controls (e.g. "start over"). */
  actions?: ReactNode
  onAnswer?: (questionId: Id, selected: number[]) => Promise<QuizAnswerRecord>
  onFinish: (answers: Record<Id, Answer>) => void
}

/** One attempt: question, options (maybe shuffled), feedback, navigation and the question map. */
export function QuizSession({ items, initialAnswers, back, title, actions, onAnswer, onFinish }: QuizSessionProps) {
  const s = useQuizSession(items, initialAnswers, { onAnswer, onFinish })

  // Keyboard: 1–9 pick, Enter check/next, ← → navigate. A ref keeps the listener stable.
  const session = useRef(s)
  useEffect(() => {
    session.current = s
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { question, answer, isMultiple, pick, checkDraft, next, prev } = session.current
      if (!question || (e.target as HTMLElement).closest('input, textarea, [role=dialog]') || e.metaKey || e.ctrlKey) return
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

  const q = s.question
  if (!q) return null
  const { answer } = s

  const stateOf = (shown: number): { state: AnswerState; tag?: string } => {
    const picked = s.selected.includes(shown)
    if (!answer) return { state: picked ? 'selected' : 'idle' }
    const right = q.correct_answers.includes(s.order[shown])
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
          <PageHeader
            back={back}
            title={title}
            actions={
              <>
                {actions}
                <span className="self-center text-sm text-muted-foreground tabular-nums">
                  Câu {s.index + 1} / {s.total}
                </span>
              </>
            }
          />
          <Progress value={(s.answeredCount / s.total) * 100} className="h-1.5 [&>*]:bg-brand" />
        </div>

        <section aria-labelledby="q-text" className="flex flex-col gap-5 rounded-2xl border bg-card p-6 shadow-xs sm:p-9">
          <Badge className="bg-brand-soft text-brand-ink">{s.isMultiple ? `Chọn ${q.correct_answers.length} đáp án đúng` : 'Chọn 1 đáp án'}</Badge>
          <h2 id="q-text" className="text-[clamp(20px,2.6vw,24px)] leading-snug font-medium whitespace-pre-wrap">
            {q.question_text}
          </h2>

          <div role={s.isMultiple ? 'group' : 'radiogroup'} aria-labelledby="q-text" className="flex flex-col gap-2.5">
            {s.order.map((original, shown) => {
              const { state, tag } = stateOf(shown)
              return (
                <AnswerOption
                  key={original}
                  index={shown}
                  state={state}
                  tag={tag}
                  role={s.isMultiple ? 'checkbox' : 'radio'}
                  aria-checked={s.selected.includes(shown)}
                  disabled={!!answer}
                  onClick={() => s.pick(shown)}
                >
                  {q.options[original]}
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
            {s.index === s.total - 1 ? 'Xem kết quả' : 'Câu tiếp theo'}
            <ArrowRight />
          </Button>
        </div>
      </div>

      <div className="lg:w-64 lg:shrink-0">
        <QuestionMap
          questions={items.map((it) => it.question)}
          answers={s.answersByIndex}
          current={s.index}
          reachable={s.reachable}
          correctCount={s.correctCount}
          onJump={s.goTo}
        />
      </div>
    </div>
  )
}
