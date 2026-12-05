import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export type AnswerState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed'

const container: Record<AnswerState, string> = {
  idle: 'border-border bg-card enabled:hover:border-input enabled:hover:bg-muted/60',
  selected: 'border-foreground ring-1 ring-foreground',
  correct: 'border-success border-[1.5px] bg-success-soft',
  wrong: 'border-danger border-[1.5px] bg-danger-soft',
  missed: 'border-success border-[1.5px] border-dashed',
}

const key: Record<AnswerState, string> = {
  idle: 'border-input text-muted-foreground',
  selected: 'border-foreground bg-foreground text-background',
  correct: 'border-success bg-success text-white',
  wrong: 'border-danger bg-danger text-white',
  missed: 'border-success text-success-ink',
}

interface AnswerOptionProps extends ComponentProps<'button'> {
  index: number
  state: AnswerState
  tag?: string
}

/** One answer choice (A, B, C…) used by quizzes and exercises. */
export function AnswerOption({ index, state, tag, children, className, ...props }: AnswerOptionProps) {
  return (
    <button
      type="button"
      className={cn(
        'flex w-full items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left leading-relaxed transition-colors disabled:cursor-default',
        container[state],
        className,
      )}
      {...props}
    >
      <span className={cn('grid size-6.5 shrink-0 place-items-center rounded-md border text-[13px] font-semibold', key[state])}>
        {String.fromCharCode(65 + index)}
      </span>
      <span className="flex-1 pt-px">{children}</span>
      {tag && (
        <span className={cn('shrink-0 pt-0.5 text-xs font-semibold', state === 'wrong' ? 'text-danger-ink' : 'text-success-ink')}>{tag}</span>
      )}
    </button>
  )
}
