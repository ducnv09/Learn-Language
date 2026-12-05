import { Link } from 'react-router-dom'
import { Clock, ListChecks, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import type { Id, QuizBank } from '@/types/api'
import { prefetchQuiz } from '../api'

const dateFmt = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

interface QuizCardProps {
  quiz: QuizBank
  selectable: boolean
  selected: boolean
  onToggle: (id: Id) => void
  onDelete: (quiz: QuizBank) => void
}

export function QuizCard({ quiz, selectable, selected, onToggle, onDelete }: QuizCardProps) {
  const count = quiz.question_count ?? 0
  const warm = () => prefetchQuiz(quiz.id)

  return (
    <article
      onMouseEnter={warm}
      onFocus={warm}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-xs transition-[border-color,box-shadow] hover:border-input hover:shadow-md',
        selected && 'border-brand ring-3 ring-brand-soft',
      )}
    >
      <div className="flex min-h-9 items-center gap-2.5">
        {selectable ? (
          <Checkbox checked={selected} onCheckedChange={() => onToggle(quiz.id)} aria-label={`Chọn ${quiz.title}`} className="size-5" />
        ) : (
          <span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand-strong" aria-hidden>
            <ListChecks className="size-4.5" />
          </span>
        )}
        <Badge variant="secondary">{count} câu</Badge>
        {!selectable && (
          <div className="ml-auto flex gap-0.5">
            <Button asChild variant="ghost" size="icon-sm" aria-label={`Sửa ${quiz.title}`}>
              <Link to={`/quizzes/edit/${quiz.id}`}>
                <Pencil />
              </Link>
            </Button>
            <Button variant="ghost" size="icon-sm" className="hover:bg-danger-soft hover:text-danger" onClick={() => onDelete(quiz)} aria-label={`Xóa ${quiz.title}`}>
              <Trash2 />
            </Button>
          </div>
        )}
      </div>

      <h3 className="text-xl leading-snug">
        {selectable ? (
          <button type="button" className="text-left" onClick={() => onToggle(quiz.id)}>
            {quiz.title}
          </button>
        ) : (
          <Link to={`/quizzes/study/${quiz.id}`} className="hover:text-brand-strong">
            {quiz.title}
          </Link>
        )}
      </h3>
      {quiz.description && <p className="line-clamp-2 text-sm text-muted-foreground">{quiz.description}</p>}

      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="size-3.5" aria-hidden />
        {dateFmt.format(new Date(quiz.created_at))}
      </span>

      {!selectable && (
        <Button asChild size="sm" variant={count > 0 ? 'default' : 'outline'} className="mt-auto self-start">
          <Link to={count > 0 ? `/quizzes/study/${quiz.id}` : `/quizzes/edit/${quiz.id}`}>{count > 0 ? 'Bắt đầu ôn' : 'Thêm câu hỏi'}</Link>
        </Button>
      )}
    </article>
  )
}
