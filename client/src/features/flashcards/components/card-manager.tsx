import { useMemo, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { cn } from '@/lib/utils'
import type { Flashcard, FlashcardInput, Id } from '@/types/api'
import { useDeleteFlashcards, useSaveFlashcard } from '../api'
import { FlashcardFormDialog } from './flashcard-form-dialog'

interface RowProps {
  card: Flashcard
  index: number
  selected: boolean
  onToggle: (id: Id) => void
  onEdit: (card: Flashcard) => void
  onDelete: (ids: Id[]) => void
}

function SortableRow({ card, index, selected, onToggle, onEdit, onDelete }: RowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-3 rounded-xl border bg-card px-3.5 py-3',
        selected && 'border-brand bg-brand-soft',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <Checkbox checked={selected} onCheckedChange={() => onToggle(card.id)} aria-label={`Chọn ${card.word}`} />
      <button type="button" className="grid h-8 w-6 cursor-grab touch-none place-items-center text-muted-foreground" aria-label="Kéo để sắp xếp" {...attributes} {...listeners}>
        <GripVertical className="size-4" />
      </button>
      <span className="w-6 text-right text-sm text-muted-foreground tabular-nums">{index + 1}</span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{card.word}</span>
        {(card.translation || card.definition) && <span className="truncate text-sm text-muted-foreground">{card.translation || card.definition}</span>}
      </div>
      <Button variant="ghost" size="icon-sm" onClick={() => onEdit(card)} aria-label={`Sửa ${card.word}`}>
        <Pencil />
      </Button>
      <Button variant="ghost" size="icon-sm" className="hover:bg-danger-soft hover:text-danger" onClick={() => onDelete([card.id])} aria-label={`Xóa ${card.word}`}>
        <Trash2 />
      </Button>
    </div>
  )
}

/** Edit mode of a deck: add, edit, delete and (locally) reorder words. */
export default function CardManager({ deckId, cards }: { deckId: string; cards: Flashcard[] }) {
  const save = useSaveFlashcard(deckId)
  const remove = useDeleteFlashcards(deckId)

  const [order, setOrder] = useState<Id[]>([])
  const [selected, setSelected] = useState<Id[]>([])
  const [editing, setEditing] = useState<Flashcard | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Id[] | null>(null)

  const sorted = useMemo(() => {
    const pos = new Map(order.map((id, i) => [id, i]))
    return [...cards].sort((a, b) => (pos.get(a.id) ?? Infinity) - (pos.get(b.id) ?? Infinity))
  }, [cards, order])

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const ids = sorted.map((c) => c.id)
    setOrder(arrayMove(ids, ids.indexOf(Number(active.id)), ids.indexOf(Number(over.id))))
  }

  const toggle = (id: Id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allSelected = cards.length > 0 && selected.length === cards.length

  const handleSave = (card: FlashcardInput & { id?: Id }) =>
    save.mutate(card, {
      onSuccess: () => {
        toast.success(card.id ? 'Đã lưu thay đổi' : 'Đã thêm từ')
        setEditing(null)
      },
      onError: (err) => toast.error(err.message),
    })

  const handleDelete = () =>
    pendingDelete &&
    remove.mutate(pendingDelete, {
      onSuccess: () => {
        toast.success(`Đã xóa ${pendingDelete.length} từ`)
        setSelected((s) => s.filter((id) => !pendingDelete.includes(id)))
        setPendingDelete(null)
      },
      onError: (err) => toast.error(err.message),
    })

  return (
    <section aria-label="Quản lý từ vựng" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={!cards.length} onClick={() => setSelected(allSelected ? [] : cards.map((c) => c.id))}>
          {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
        </Button>
        {selected.length > 0 && (
          <Button size="sm" className="bg-destructive text-white hover:bg-destructive/90" onClick={() => setPendingDelete(selected)}>
            <Trash2 />
            Xóa ({selected.length})
          </Button>
        )}
        <Button size="sm" className="ml-auto" onClick={() => setEditing('new')}>
          <Plus />
          Thêm từ
        </Button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sorted.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {sorted.map((card, i) => (
              <SortableRow
                key={card.id}
                card={card}
                index={i}
                selected={selected.includes(card.id)}
                onToggle={toggle}
                onEdit={setEditing}
                onDelete={setPendingDelete}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {editing && (
        <FlashcardFormDialog
          key={editing === 'new' ? 'new' : editing.id}
          card={editing === 'new' ? null : editing}
          saving={save.isPending}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Xóa từ vựng"
        description={`Xóa ${pendingDelete?.length ?? 0} từ đã chọn? Không thể hoàn tác.`}
        confirmText="Xóa"
        destructive
        busy={remove.isPending}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  )
}
