import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, Plus, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { useQuestions, useQuiz, useSaveQuiz } from '../api'
import { QuestionEditor, type EditableQuestion } from '../components/question-editor'

let tempId = 0
const blankQuestion = (): EditableQuestion => ({ key: `new-${++tempId}`, question_text: '', options: ['', '', '', ''], correct_answers: [0], explanation: '' })

interface QuizEditorProps {
  id: string
  initialBank: { title: string; description: string }
  initialQuestions: EditableQuestion[]
}

function QuizEditor({ id, initialBank, initialQuestions }: QuizEditorProps) {
  const navigate = useNavigate()
  const save = useSaveQuiz(id)
  const [bank, setBank] = useState(initialBank)
  const [questions, setQuestions] = useState(initialQuestions)
  const [removing, setRemoving] = useState<number | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!bank.title.trim()) return toast.error('Hãy nhập tên bộ câu hỏi')
    const blank = questions.findIndex((q) => !q.question_text.trim())
    if (blank !== -1) return toast.error(`Câu ${blank + 1} chưa có nội dung`)

    save.mutate(
      {
        bank: { title: bank.title.trim(), description: bank.description },
        questions: questions.map(({ question_text, options, correct_answers, explanation }) => ({ question_text, options, correct_answers, explanation })),
      },
      {
        onSuccess: () => {
          toast.success('Đã lưu bộ câu hỏi')
          navigate('/quizzes')
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      <PageHeader back={{ to: '/quizzes', label: 'Bộ câu hỏi' }} title="Sửa bộ câu hỏi" />

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
        <div className="grid gap-1.5">
          <Label htmlFor="bank-title">Tên bộ câu hỏi</Label>
          <Input id="bank-title" value={bank.title} onChange={(e) => setBank({ ...bank, title: e.target.value })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="bank-desc">Mô tả</Label>
          <Textarea id="bank-desc" value={bank.description} onChange={(e) => setBank({ ...bank, description: e.target.value })} />
        </div>
      </section>

      <h2 className="text-2xl">{questions.length} câu hỏi</h2>

      <div className="flex flex-col gap-4">
        {questions.map((q, i) => (
          <QuestionEditor
            key={q.key}
            q={q}
            index={i}
            onChange={(updated) => setQuestions((list) => list.map((x, j) => (j === i ? updated : x)))}
            onRemove={() => setRemoving(i)}
          />
        ))}
        <button
          type="button"
          onClick={() => setQuestions((list) => [...list, blankQuestion()])}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-input font-medium text-muted-foreground transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-strong"
        >
          <Plus className="size-4.5" />
          Thêm câu hỏi
        </button>
      </div>

      <div className="sticky bottom-4 flex justify-end gap-2.5 rounded-xl border bg-card p-3 shadow-md">
        <Button asChild variant="outline">
          <Link to="/quizzes">Hủy</Link>
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}
          Lưu thay đổi
        </Button>
      </div>

      <ConfirmDialog
        open={removing !== null}
        title="Xóa câu hỏi"
        description={`Xóa câu ${(removing ?? 0) + 1}? Thay đổi chỉ áp dụng khi bạn bấm Lưu.`}
        confirmText="Xóa"
        destructive
        onConfirm={() => {
          setQuestions((list) => list.filter((_, j) => j !== removing))
          setRemoving(null)
        }}
        onCancel={() => setRemoving(null)}
      />
    </form>
  )
}

export default function QuizEditPage() {
  const { id = '' } = useParams()
  const quiz = useQuiz(id)
  const questions = useQuestions(id)

  if (quiz.isPending || quiz.isPlaceholderData || questions.isPending) return <PageSkeleton cards={2} />
  if (quiz.error || questions.error || !quiz.data || !questions.data) return <ErrorAlert error={quiz.error ?? questions.error} />

  return (
    <QuizEditor
      key={id}
      id={id}
      initialBank={{ title: quiz.data.title, description: quiz.data.description ?? '' }}
      initialQuestions={questions.data.map((q) => ({
        key: String(q.id),
        question_text: q.question_text,
        options: [...q.options],
        correct_answers: [...q.correct_answers],
        explanation: q.explanation ?? '',
      }))}
    />
  )
}
