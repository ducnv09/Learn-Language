import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Flashcard, FlashcardInput, Id } from '@/types/api'

type FieldKey = keyof FlashcardInput

const FIELDS: { key: FieldKey; label: string; placeholder: string; multiline?: boolean }[] = [
  { key: 'word', label: 'Từ vựng', placeholder: 'Vd: resilient' },
  { key: 'pronunciation', label: 'Phiên âm', placeholder: '/rɪˈzɪliənt/' },
  { key: 'definition', label: 'Định nghĩa', placeholder: 'Nghĩa tiếng Anh', multiline: true },
  { key: 'translation', label: 'Nghĩa tiếng Việt', placeholder: 'Kiên cường' },
  { key: 'example_sentence', label: 'Câu ví dụ', placeholder: 'She is resilient in the face of failure.', multiline: true },
]

const toForm = (card?: Flashcard | null): Record<FieldKey, string> => ({
  word: card?.word ?? '',
  pronunciation: card?.pronunciation ?? '',
  definition: card?.definition ?? '',
  translation: card?.translation ?? '',
  example_sentence: card?.example_sentence ?? '',
})

interface FlashcardFormDialogProps {
  /** null = create a new card. Mount with a `key` per card so the form resets. */
  card: Flashcard | null
  saving: boolean
  onSave: (card: FlashcardInput & { id?: Id }) => void
  onClose: () => void
}

export function FlashcardFormDialog({ card, saving, onSave, onClose }: FlashcardFormDialogProps) {
  const [form, setForm] = useState(() => toForm(card))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (form.word.trim()) onSave({ ...form, id: card?.id })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl">{card ? 'Sửa từ vựng' : 'Thêm từ mới'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          {FIELDS.map((f) => {
            const Field = f.multiline ? Textarea : Input
            return (
              <div key={f.key} className="grid gap-1.5">
                <Label htmlFor={`fc-${f.key}`}>{f.label}</Label>
                <Field
                  id={`fc-${f.key}`}
                  placeholder={f.placeholder}
                  required={f.key === 'word'}
                  value={form[f.key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                />
              </div>
            )
          })}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={!form.word.trim() || saving}>
              {saving && <Loader2 className="animate-spin" />}
              {card ? 'Lưu thay đổi' : 'Thêm từ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
