import { useState } from 'react'
import { ListChecks, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { QuizAttemptMode, StartAttemptInput } from '@/types/api'
import { readShufflePrefs, saveShufflePrefs } from '../quiz-prefs'

interface QuizSetupProps {
  total: number
  correct: number
  wrong: number
  pending: boolean
  onStart: (input: StartAttemptInput) => void
}

/** Start screen: last results, all vs wrong-only, shuffle options. */
export function QuizSetup({ total, correct, wrong, pending, onStart }: QuizSetupProps) {
  const [mode, setMode] = useState<QuizAttemptMode>('all')
  const [prefs, setPrefs] = useState(readShufflePrefs)
  const answered = correct + wrong

  const modes = [
    { id: 'all' as const, icon: ListChecks, title: `Tất cả ${total} câu`, desc: 'Làm lại toàn bộ bộ câu hỏi', disabled: false },
    {
      id: 'wrong' as const,
      icon: RotateCcw,
      title: `Chỉ ôn câu sai (${wrong})`,
      desc: wrong ? 'Những câu lần gần nhất bạn trả lời sai' : 'Chưa có câu nào sai',
      disabled: wrong === 0,
    },
  ]

  const toggle = (key: keyof typeof prefs) => (checked: boolean | 'indeterminate') => {
    const nextPrefs = { ...prefs, [key]: checked === true }
    setPrefs(nextPrefs)
    saveShufflePrefs(nextPrefs)
  }

  return (
    <section className="flex flex-col gap-7 rounded-2xl border bg-card p-6 shadow-xs sm:p-9">
      {answered > 0 && (
        <p className="text-muted-foreground">
          Kết quả gần nhất: <strong className="text-success-ink">{correct} đúng</strong> ·{' '}
          <strong className="text-danger-ink">{wrong} sai</strong>
          {total > answered && ` · ${total - answered} chưa làm`}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-xl">Ôn những câu nào?</h2>
        <div role="radiogroup" aria-label="Phạm vi ôn" className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {modes.map(({ id, icon: Icon, title, desc, disabled }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={mode === id}
              disabled={disabled}
              onClick={() => setMode(id)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-xl border bg-card px-4.5 py-4 text-left transition-colors enabled:hover:border-input disabled:opacity-50',
                mode === id && 'border-brand bg-brand-soft ring-1 ring-brand',
              )}
            >
              <Icon className={cn('mb-1.5 size-5 text-muted-foreground', mode === id && 'text-brand-strong')} aria-hidden />
              <strong className="font-semibold">{title}</strong>
              <span className="text-sm text-muted-foreground">{desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl">Thứ tự</h2>
        <div className="flex flex-col gap-3">
          <Label className="flex items-center gap-3 font-normal">
            <Checkbox checked={prefs.shuffle_questions} onCheckedChange={toggle('shuffle_questions')} className="size-5" />
            Xáo trộn thứ tự câu hỏi
          </Label>
          <Label className="flex items-center gap-3 font-normal">
            <Checkbox checked={prefs.shuffle_options} onCheckedChange={toggle('shuffle_options')} className="size-5" />
            Xáo trộn thứ tự đáp án
          </Label>
        </div>
      </div>

      <Button className="self-start" disabled={pending} onClick={() => onStart({ mode, ...prefs })}>
        {pending ? 'Đang chuẩn bị…' : 'Bắt đầu'}
      </Button>
    </section>
  )
}
