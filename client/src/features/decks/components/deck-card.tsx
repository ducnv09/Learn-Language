import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, GraduationCap, Layers, Pencil, Repeat, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { prefetchDeck, useReviewCounts } from '@/features/flashcards/api'
import { prefetchExercise } from '@/features/exercises/api'
import { cn } from '@/lib/utils'
import type { Deck, Id } from '@/types/api'

interface DeckCardProps {
  deck: Deck
  selectable?: boolean
  selected?: boolean
  onToggle?: (id: Id) => void
  onRename?: (deck: Deck, name: string) => void
  onDelete?: (deck: Deck) => void
}

export function DeckCard({ deck, selectable, selected, onToggle, onRename, onDelete }: DeckCardProps) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(deck.name)

  const cancel = () => {
    setEditing(false)
    setName(deck.name)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed && trimmed !== deck.name) onRename?.(deck, trimmed)
    setEditing(false)
  }

  const warm = () => prefetchDeck(deck.id)
  const dueCount = useReviewCounts().data?.decks.find((d) => d.deck_id === deck.id)?.total ?? 0

  return (
    <article
      onMouseEnter={warm}
      onFocus={warm}
      className={cn(
        'group flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-xs transition-[border-color,box-shadow] hover:border-input hover:shadow-md',
        selected && 'border-brand ring-3 ring-brand-soft',
      )}
    >
      <div className="flex min-h-9 items-center gap-2.5">
        {selectable ? (
          <Checkbox checked={selected} onCheckedChange={() => onToggle?.(deck.id)} aria-label={`Chọn ${deck.name}`} className="size-5" />
        ) : (
          <span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand-strong" aria-hidden>
            <Layers className="size-4.5" />
          </span>
        )}
        <Badge variant="secondary">{deck.card_count ?? 0} từ</Badge>
        {dueCount > 0 && <Badge className="bg-brand-soft text-brand-ink">{dueCount} cần ôn</Badge>}
        {onRename && !selectable && !editing && (
          <div className="ml-auto flex gap-0.5">
            <Button variant="ghost" size="icon-sm" onClick={() => setEditing(true)} aria-label="Đổi tên">
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon-sm" className="hover:bg-danger-soft hover:text-danger" onClick={() => onDelete?.(deck)} aria-label="Xóa">
              <Trash2 />
            </Button>
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} className="flex items-center gap-1">
          <Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && cancel()} autoFocus aria-label="Tên bộ từ" />
          <Button type="submit" variant="ghost" size="icon" aria-label="Lưu tên">
            <Check />
          </Button>
          <Button type="button" variant="ghost" size="icon" onClick={cancel} aria-label="Hủy">
            <X />
          </Button>
        </form>
      ) : (
        <h3 className="text-xl leading-snug">
          {selectable ? (
            <button type="button" className="text-left" onClick={() => onToggle?.(deck.id)}>
              {deck.name}
            </button>
          ) : (
            <Link to={`/study/${deck.id}`} className="hover:text-brand-strong">
              {deck.name}
            </Link>
          )}
        </h3>
      )}

      {deck.description && <p className="line-clamp-2 text-sm text-muted-foreground">{deck.description}</p>}

      {!selectable && (
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {dueCount > 0 && (
            <Button asChild size="sm">
              <Link to={`/review/${deck.id}`}>
                <Repeat />
                Ôn {dueCount} từ
              </Link>
            </Button>
          )}
          <Button asChild size="sm" variant={dueCount > 0 ? 'outline' : 'default'}>
            <Link to={`/study/${deck.id}`}>Học flashcard</Link>
          </Button>
          <Button asChild size="sm" variant="outline" onMouseEnter={() => prefetchExercise(deck.id)}>
            <Link to={`/exercise/${deck.id}`}>
              <GraduationCap />
              Luyện tập
            </Link>
          </Button>
        </div>
      )}
    </article>
  )
}
