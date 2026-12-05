import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/page-header'
import { useGenerateDeck } from '@/features/upload/api'
import { AiCreateForm } from '@/features/upload/components/ai-create-form'

export default function DeckCreatePage() {
  const generateDeck = useGenerateDeck()

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      <PageHeader
        back={{ to: '/decks', label: 'Bộ từ vựng' }}
        title="Tạo bộ từ vựng bằng AI"
        description="Tải giáo trình, danh sách từ hay tài liệu tiếng Anh lên — AI trích từ vựng, tạo flashcard và bài tập. Muốn tạo câu hỏi trắc nghiệm từ đề thi? Dùng Bộ câu hỏi → Tạo bộ câu hỏi."
      />

      <AiCreateForm
        nameLabel="Đặt tên bộ từ (tùy chọn)"
        namePlaceholder="Vd: Business English, IELTS Unit 3…"
        submitLabel="Tạo flashcard và bài tập"
        generate={generateDeck.mutateAsync}
        renderResult={(res) => (
          <>
            <h2 className="text-3xl">Đã tạo {res.flashcards_count} flashcard</h2>
            <p className="text-muted-foreground">
              và {res.exercises_count} bài tập trong bộ “{res.deck.name}”.
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link to={`/study/${res.deck.id}`}>Học flashcard</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={`/exercise/${res.deck.id}`}>Luyện tập</Link>
              </Button>
            </div>
          </>
        )}
      />
    </div>
  )
}
