import type { ReactNode } from 'react'
import { CircleCheck, CircleX } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FeedbackPanelProps {
  correct: boolean
  title: ReactNode
  children?: ReactNode
}

/** The "Correct / Not quite" box shown after an answer is checked. */
export function FeedbackPanel({ correct, title, children }: FeedbackPanelProps) {
  const Icon = correct ? CircleCheck : CircleX
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-muted px-5 py-4 animate-in fade-in-0 slide-in-from-bottom-1">
      <p className={cn('flex items-center gap-2 font-heading text-lg font-semibold', correct ? 'text-success-ink' : 'text-danger-ink')}>
        <Icon className="size-5" />
        {title}
      </p>
      {children && <div className="whitespace-pre-wrap text-foreground/85">{children}</div>}
    </div>
  )
}
