import { useState } from 'react'
import { ListChecks, PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ExerciseType, Flashcard, Id } from '@/types/api'

const TYPES: { id: ExerciseType; icon: typeof ListChecks; title: string; desc: string }[] = [
  { id: 'multiple_choice', icon: ListChecks, title: 'Trắc nghiệm', desc: 'Chọn nghĩa đúng trong 4 đáp án' },
  { id: 'fill_blank', icon: PenLine, title: 'Điền từ', desc: 'Gõ lại từ dựa vào nghĩa' },
]

interface ExerciseSetupProps {
  cards: Flashcard[]
  onStart: (type: ExerciseType, chosen: Flashcard[]) => void
}

export function ExerciseSetup({ cards, onStart }: ExerciseSetupProps) {
  const [type, setType] = useState<ExerciseType>('multiple_choice')
  const [selected, setSelected] = useState<Id[]>(() => cards.map((c) => c.id))

  const toggle = (id: Id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allSelected = selected.length === cards.length

  return (
    <section className="flex flex-col gap-7 rounded-2xl border bg-card p-6 shadow-xs sm:p-9">
      <div className="flex flex-col gap-3">
        <h2 className="text-xl">Dạng bài</h2>
        <div role="radiogroup" aria-label="Dạng bài" className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {TYPES.map(({ id, icon: Icon, title, desc }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={type === id}
              onClick={() => setType(id)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-xl border bg-card px-4.5 py-4 text-left transition-colors hover:border-input',
                type === id && 'border-brand bg-brand-soft ring-1 ring-brand',
              )}
            >
              <Icon className={cn('mb-1.5 size-5 text-muted-foreground', type === id && 'text-brand-strong')} aria-hidden />
              <strong className="font-semibold">{title}</strong>
              <span className="text-sm text-muted-foreground">{desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl">
            Từ cần ôn{' '}
            <span className="font-sans text-sm font-medium text-muted-foreground">
              {selected.length}/{cards.length}
            </span>
          </h2>
          <Button variant="ghost" size="sm" onClick={() => setSelected(allSelected ? [] : cards.map((c) => c.id))}>
            {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </Button>
        </div>
        <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto p-0.5">
          {cards.map((card) => {
            const on = selected.includes(card.id)
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(card.id)}
                className={cn(
                  'h-8.5 rounded-full border border-input px-3.5 text-sm text-muted-foreground transition-colors',
                  on && 'border-foreground bg-foreground text-background',
                )}
              >
                {card.word}
              </button>
            )
          })}
        </div>
      </div>

      <Button className="self-start" disabled={selected.length === 0} onClick={() => onStart(type, cards.filter((c) => selected.includes(c.id)))}>
        Bắt đầu luyện tập
      </Button>
    </section>
  )
}
