import type { ReactNode } from 'react'
import { ListChecks, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { useSelection } from '@/hooks/use-selection'

interface SelectionToolbarProps<T> {
  selection: ReturnType<typeof useSelection<T>>
  canSelect: boolean
  onDeleteSelected: () => void
  /** Shown when not selecting, e.g. the "create" button. */
  children: ReactNode
}

export function SelectionToolbar<T>({ selection, canSelect, onDeleteSelected, children }: SelectionToolbarProps<T>) {
  if (!selection.active) {
    return (
      <>
        {canSelect && (
          <Button variant="outline" onClick={selection.start}>
            <ListChecks />
            Chọn nhiều
          </Button>
        )}
        {children}
      </>
    )
  }

  return (
    <>
      <Button variant="outline" onClick={selection.toggleAll}>
        {selection.allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
      </Button>
      <Button className="bg-destructive text-white hover:bg-destructive/90" disabled={!selection.selected.length} onClick={onDeleteSelected}>
        <Trash2 />
        Xóa ({selection.selected.length})
      </Button>
      <Button variant="ghost" onClick={selection.stop}>
        Xong
      </Button>
    </>
  )
}
