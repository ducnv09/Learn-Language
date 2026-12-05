import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { SelectionToolbar } from '@/components/common/selection-toolbar'
import { useSelection } from '@/hooks/use-selection'
import type { Deck, Id } from '@/types/api'
import { useDecks, useDeleteDecks, useUpdateDeck } from '../api'
import { CreateDeckDialog } from '../components/create-deck-dialog'
import { DeckCard } from '../components/deck-card'

export default function DecksPage() {
  const { data: decks = [], isPending, error } = useDecks()
  const updateDeck = useUpdateDeck()
  const deleteDecks = useDeleteDecks()
  const selection = useSelection<Id>(decks.map((d) => d.id))

  const [creating, setCreating] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ ids: Id[]; label: string } | null>(null)

  const rename = (deck: Deck, name: string) =>
    updateDeck.mutate({ id: deck.id, name }, { onSuccess: () => toast.success('Đã đổi tên'), onError: (err) => toast.error(err.message) })

  const confirmDelete = () =>
    pendingDelete &&
    deleteDecks.mutate(pendingDelete.ids, {
      onSuccess: () => {
        toast.success(`Đã xóa ${pendingDelete.ids.length} bộ từ`)
        setPendingDelete(null)
        selection.stop()
      },
      onError: (err) => toast.error(err.message),
    })

  if (isPending) return <PageSkeleton cards={6} />

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title="Bộ từ vựng"
        description={`${decks.length} bộ từ · bấm vào một bộ để học flashcard`}
        actions={
          <SelectionToolbar
            selection={selection}
            canSelect={decks.length > 0}
            onDeleteSelected={() => setPendingDelete({ ids: selection.selected, label: `${selection.selected.length} bộ từ đã chọn` })}
          >
            <Button variant="outline" onClick={() => setCreating(true)}>
              <Plus />
              Bộ trống
            </Button>
            <Button asChild>
              <Link to="/decks/create">
                <Sparkles />
                Tạo bằng AI
              </Link>
            </Button>
          </SelectionToolbar>
        }
      />

      <ErrorAlert error={error} />

      {!error && decks.length === 0 ? (
        <EmptyState icon={Layers} title="Chưa có bộ từ nào" description="Tạo một bộ trống hoặc tải tài liệu lên để AI tạo giúp bạn.">
          <Button asChild>
            <Link to="/decks/create">
              <Sparkles />
              Tạo bằng AI
            </Link>
          </Button>
          <Button variant="outline" onClick={() => setCreating(true)}>
            Tạo bộ trống
          </Button>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {decks.map((deck) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              selectable={selection.active}
              selected={selection.isSelected(deck.id)}
              onToggle={selection.toggle}
              onRename={rename}
              onDelete={(d) => setPendingDelete({ ids: [d.id], label: `"${d.name}"` })}
            />
          ))}
        </div>
      )}

      <CreateDeckDialog open={creating} onOpenChange={setCreating} />

      <ConfirmDialog
        open={!!pendingDelete}
        title="Xóa bộ từ vựng"
        description={`Xóa ${pendingDelete?.label}? Toàn bộ flashcard và bài tập bên trong sẽ bị xóa vĩnh viễn.`}
        confirmText="Xóa"
        destructive
        busy={deleteDecks.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
