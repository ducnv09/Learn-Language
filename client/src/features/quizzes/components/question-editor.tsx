import { Plus, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { QuestionInput } from '@/types/api'

/** A question being edited; `key` is a stable React key for new and existing questions. */
export type EditableQuestion = QuestionInput & { key: string }

interface QuestionEditorProps {
  q: EditableQuestion
  index: number
  onChange: (q: EditableQuestion) => void
  onRemove: () => void
}

const letter = (i: number) => String.fromCharCode(65 + i)

export function QuestionEditor({ q, index, onChange, onRemove }: QuestionEditorProps) {
  const set = (patch: Partial<EditableQuestion>) => onChange({ ...q, ...patch })

  const toggleCorrect = (i: number) => {
    const has = q.correct_answers.includes(i)
    if (has && q.correct_answers.length === 1) return // keep at least one correct answer
    set({ correct_answers: has ? q.correct_answers.filter((x) => x !== i) : [...q.correct_answers, i].sort((a, b) => a - b) })
  }

  const removeOption = (i: number) => {
    if (q.options.length <= 2) return
    const correct = q.correct_answers.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x))
    set({ options: q.options.filter((_, j) => j !== i), correct_answers: correct.length ? correct : [0] })
  }

  return (
    <article className="flex flex-col gap-3.5 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2.5">
        <h3 className="text-lg">Câu {index + 1}</h3>
        <Badge variant="secondary">{q.correct_answers.length > 1 ? 'Nhiều đáp án' : 'Một đáp án'}</Badge>
        <Button variant="ghost" size="icon-sm" className="ml-auto hover:bg-danger-soft hover:text-danger" onClick={onRemove} aria-label={`Xóa câu ${index + 1}`}>
          <Trash2 />
        </Button>
      </div>

      <Textarea aria-label={`Nội dung câu ${index + 1}`} placeholder="Nội dung câu hỏi…" value={q.question_text} onChange={(e) => set({ question_text: e.target.value })} />

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-foreground/80">Đáp án — tích vào đáp án đúng</span>
        {q.options.map((opt, i) => {
          const correct = q.correct_answers.includes(i)
          return (
            <div key={i} className={cn('flex items-center gap-2.5 rounded-lg border border-transparent py-1 pr-1 pl-2.5', correct && 'border-success bg-success-soft')}>
              <Checkbox checked={correct} onCheckedChange={() => toggleCorrect(i)} aria-label={`Đáp án ${letter(i)} đúng`} />
              <span className={cn('grid size-6.5 shrink-0 place-items-center rounded-md border border-input text-xs font-semibold text-muted-foreground', correct && 'border-success bg-success text-white')}>
                {letter(i)}
              </span>
              <Input
                className="flex-1"
                placeholder={`Đáp án ${letter(i)}`}
                value={opt}
                onChange={(e) => set({ options: q.options.map((o, j) => (j === i ? e.target.value : o)) })}
                aria-label={`Nội dung đáp án ${letter(i)}`}
              />
              <Button variant="ghost" size="icon-sm" onClick={() => removeOption(i)} disabled={q.options.length <= 2} aria-label={`Bỏ đáp án ${letter(i)}`}>
                <X />
              </Button>
            </div>
          )
        })}
        <Button variant="ghost" size="sm" className="self-start" onClick={() => set({ options: [...q.options, ''] })}>
          <Plus />
          Thêm đáp án
        </Button>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`exp-${q.key}`}>Giải thích (tùy chọn)</Label>
        <Textarea id={`exp-${q.key}`} value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} />
      </div>
    </article>
  )
}
