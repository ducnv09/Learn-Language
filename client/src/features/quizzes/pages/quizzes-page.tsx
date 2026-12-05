import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ListChecks, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { SelectionToolbar } from '@/components/common/selection-toolbar'
import { useSelection } from '@/hooks/use-selection'
import type { Id } from '@/types/api'
import { useDeleteQuizzes, useQuizzes } from '../api'
import { QuizCard } from '../components/quiz-card'

export default function QuizzesPage() {
  const { data: quizzes = [], isPending, error } = useQuizzes()
  const remove = useDeleteQuizzes()
  const selection = useSelection<Id>(quizzes.map((q) => q.id))
  const [pendingDelete, setPendingDelete] = useState<{ ids: Id[]; label: string } | null>(null)

  const confirmDelete = () =>
    pendingDelete &&
    remove.mutate(pendingDelete.ids, {
      onSuccess: () => {
        toast.success(`Đã xóa ${pendingDelete.ids.length} bộ câu hỏi`)
        setPendingDelete(null)
        selection.stop()
      },
      onError: (err) => toast.error(err.message),
    })

  if (isPending) return <PageSkeleton cards={6} />

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title="Bộ câu hỏi"
        description="Ôn thi trắc nghiệm với câu hỏi AI trích từ tài liệu của bạn."
        actions={
          <SelectionToolbar
            selection={selection}
            canSelect={quizzes.length > 0}
            onDeleteSelected={() => setPendingDelete({ ids: selection.selected, label: `${selection.selected.length} bộ câu hỏi đã chọn` })}
          >
            <Button asChild>
              <Link to="/quizzes/create">
                <Plus />
                Tạo bộ câu hỏi
              </Link>
            </Button>
          </SelectionToolbar>
        }
      />

      <ErrorAlert error={error} />

      {!error && quizzes.length === 0 ? (
        <EmptyState icon={ListChecks} title="Chưa có bộ câu hỏi nào" description="Tải đề cương hoặc đề thi lên để AI tạo câu hỏi trắc nghiệm.">
          <Button asChild>
            <Link to="/quizzes/create">Tạo bộ câu hỏi</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {quizzes.map((quiz) => (
            <QuizCard
              key={quiz.id}
              quiz={quiz}
              selectable={selection.active}
              selected={selection.isSelected(quiz.id)}
              onToggle={selection.toggle}
              onDelete={(q) => setPendingDelete({ ids: [q.id], label: `"${q.title}"` })}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Xóa bộ câu hỏi"
        description={`Xóa ${pendingDelete?.label}? Toàn bộ câu hỏi bên trong sẽ bị xóa vĩnh viễn.`}
        confirmText="Xóa"
        destructive
        busy={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
