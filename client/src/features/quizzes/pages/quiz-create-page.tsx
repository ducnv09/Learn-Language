import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/page-header'
import { AiCreateForm } from '@/features/upload/components/ai-create-form'
import { useGenerateQuiz } from '../api'

export default function QuizCreatePage() {
  const generateQuiz = useGenerateQuiz()

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      <PageHeader
        back={{ to: '/quizzes', label: 'Bộ câu hỏi' }}
        title="Tạo bộ câu hỏi bằng AI"
        description="Tải đề cương, đề thi hoặc ảnh chụp lên — AI trích câu hỏi trắc nghiệm kèm đáp án và giải thích."
      />

      <AiCreateForm
        nameLabel="Đặt tên bộ câu hỏi (tùy chọn)"
        namePlaceholder="Vd: Oracle Database, Tiếng Anh B1…"
        submitLabel="Tạo bộ câu hỏi"
        generate={generateQuiz.mutateAsync}
        renderResult={(res) => (
          <>
            <h2 className="text-3xl">Đã tạo {res.questions_count} câu hỏi</h2>
            <p className="text-muted-foreground">Trong bộ “{res.quizBank.title}”.</p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link to={`/quizzes/study/${res.quizBank.id}`}>Bắt đầu ôn</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={`/quizzes/edit/${res.quizBank.id}`}>Xem và sửa câu hỏi</Link>
              </Button>
            </div>
          </>
        )}
      />
    </div>
  )
}
