import { useState } from 'react'

/** Multi-select state for a list of ids ("Chọn nhiều" mode on list pages). */
export function useSelection<T>(allIds: T[]) {
  const [active, setActive] = useState(false)
  const [selected, setSelected] = useState<T[]>([])

  const allSelected = allIds.length > 0 && selected.length === allIds.length

  return {
    active,
    selected,
    allSelected,
    isSelected: (id: T) => selected.includes(id),
    toggle: (id: T) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
    toggleAll: () => setSelected(allSelected ? [] : allIds),
    start: () => setActive(true),
    stop: () => {
      setActive(false)
      setSelected([])
    },
  }
}
