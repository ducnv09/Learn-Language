import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Flashcard } from '@/types/api'

const face = 'absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto rounded-2xl border p-8 shadow-md backface-hidden'
const label = 'absolute top-5 left-6 text-xs font-semibold tracking-wider text-brand-strong uppercase'

interface FlashcardViewProps {
  card: Flashcard
  /** Controlled mode (review): the parent owns the side shown. */
  flipped?: boolean
  onFlip?: () => void
  hint?: string
}

/** Two-sided flashcard; click or Space flips it. Remount (key) to reset to the front. */
export function FlashcardView({ card, flipped: controlled, onFlip, hint = 'Bấm hoặc nhấn Space để lật' }: FlashcardViewProps) {
  const [own, setOwn] = useState(false)
  const flipped = controlled ?? own

  return (
    <button
      type="button"
      onClick={onFlip ?? (() => setOwn((f) => !f))}
      aria-label={flipped ? 'Lật về mặt từ' : 'Lật xem nghĩa'}
      className="perspective block h-[clamp(300px,46vh,400px)] w-full text-center"
    >
      <span className={cn('preserve-3d relative block size-full transition-transform duration-500 ease-out', flipped && 'rotate-y-180')}>
        <span className={cn(face, 'bg-card')} aria-hidden={flipped}>
          <span className={label}>Từ vựng</span>
          <span className="font-heading text-[clamp(34px,6vw,52px)] leading-tight font-semibold">{card.word}</span>
          {card.pronunciation && <span className="text-lg text-muted-foreground">{card.pronunciation}</span>}
          <span className="absolute bottom-4 text-sm text-muted-foreground">{hint}</span>
        </span>
        <span className={cn(face, 'rotate-y-180 bg-muted')} aria-hidden={!flipped}>
          <span className={label}>Nghĩa</span>
          {card.definition && <span className="max-w-xl font-heading text-2xl leading-snug">{card.definition}</span>}
          {card.translation && <span className="text-lg font-medium text-brand-ink">{card.translation}</span>}
          {card.example_sentence && <span className="max-w-lg text-foreground/80 italic">“{card.example_sentence}”</span>}
        </span>
      </span>
    </button>
  )
}
