import { cn } from '@/lib/utils'
import type { Question } from '@/types/api'
import type { Answer } from '../use-quiz-session'

interface QuestionMapProps {
  questions: Question[]
  answers: Record<number, Answer>
  current: number
  reachable: number
  correctCount: number
  onJump: (index: number) => void
}

/** Grid of question numbers coloured by result; answered questions can be revisited. */
export function QuestionMap({ questions, answers, current, reachable, correctCount, onJump }: QuestionMapProps) {
  const answered = Object.keys(answers).length

  return (
    <aside aria-label="Danh sách câu hỏi" className="flex flex-col gap-3.5 rounded-2xl border bg-card p-5 shadow-xs lg:sticky lg:top-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg">Tiến độ</h2>
        <span className="text-sm text-muted-foreground">
          {correctCount} đúng · {answered - correctCount} sai
        </span>
      </div>
      <div className="grid max-h-[60vh] grid-cols-[repeat(auto-fill,minmax(34px,1fr))] gap-1.5 overflow-y-auto p-0.5">
        {questions.map((q, i) => {
          const a = answers[i]
          return (
            <button
              key={q.id}
              type="button"
              disabled={i > reachable}
              aria-current={i === current ? 'step' : undefined}
              aria-label={`Câu ${i + 1}${a ? (a.isCorrect ? ', đúng' : ', sai') : ''}`}
              onClick={() => onJump(i)}
              className={cn(
                'grid aspect-square place-items-center rounded-md border bg-card text-xs text-muted-foreground tabular-nums disabled:opacity-45',
                a?.isCorrect && 'border-success bg-success-soft text-success-ink',
                a && !a.isCorrect && 'border-danger bg-danger-soft text-danger-ink',
                i === current && 'font-semibold text-foreground outline-2 outline-offset-1 outline-foreground',
              )}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </aside>
  )
}
