import { useState, type FormEvent, type ReactNode } from 'react'
import { CircleCheck, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErrorAlert } from '@/components/common/error-alert'
import type { Id } from '@/types/api'
import { uploadFiles } from '../api'
import { FileDropzone } from './file-dropzone'

type Phase = 'idle' | 'uploading' | 'processing' | 'done'

interface AiCreateFormProps<TResult> {
  nameLabel: string
  namePlaceholder: string
  submitLabel: string
  /** Runs AI generation on the uploaded files, e.g. a react-query `mutateAsync`. */
  generate: (input: { fileIds: Id[]; name?: string }) => Promise<TResult>
  renderResult: (result: TResult) => ReactNode
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-4">
      <span className="grid size-7.5 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-ink">{n}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">{children}</div>
    </div>
  )
}

/** Pick files → name → one click uploads them and runs AI generation. */
export function AiCreateForm<TResult>({ nameLabel, namePlaceholder, submitLabel, generate, renderResult }: AiCreateFormProps<TResult>) {
  const [files, setFiles] = useState<File[]>([])
  const [name, setName] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<Error | null>(null)
  const [result, setResult] = useState<TResult | null>(null)

  const busy = phase === 'uploading' || phase === 'processing'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!files.length || busy) return
    setError(null)
    try {
      setPhase('uploading')
      const uploaded = await uploadFiles(files)
      setPhase('processing')
      setResult(await generate({ fileIds: uploaded.files.map((f) => f.id), name: name.trim() || undefined }))
      setPhase('done')
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
      setPhase('idle')
    }
  }

  const reset = () => {
    setFiles([])
    setName('')
    setResult(null)
    setPhase('idle')
  }

  if (phase === 'done' && result !== null) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center shadow-xs sm:p-12">
        <CircleCheck className="size-11 text-success" aria-hidden />
        {renderResult(result)}
        <Button variant="ghost" onClick={reset}>
          Tạo thêm từ tài liệu khác
        </Button>
      </section>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-7 rounded-2xl border bg-card p-6 shadow-xs sm:p-9">
      <Step n={1}>
        <h2 className="pt-0.5 text-xl">Chọn tài liệu</h2>
        <FileDropzone files={files} onChange={setFiles} disabled={busy} />
      </Step>

      <Step n={2}>
        <Label htmlFor="ai-name" className="pt-0.5 font-heading text-xl font-semibold">
          {nameLabel}
        </Label>
        <Input id="ai-name" placeholder={namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
      </Step>

      <ErrorAlert error={error} />

      <div className="flex flex-wrap items-center gap-3.5 sm:pl-11.5">
        <Button type="submit" size="lg" disabled={!files.length || busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {phase === 'uploading' ? 'Đang tải file lên…' : phase === 'processing' ? 'AI đang đọc tài liệu…' : submitLabel}
        </Button>
        {phase === 'processing' && <span className="text-sm text-muted-foreground">Tài liệu lớn có thể mất 1–2 phút. Đừng đóng trang này.</span>}
      </div>
    </form>
  )
}
