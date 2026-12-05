import { Link } from 'react-router-dom'
import { CloudUpload, Layers, ListChecks } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { useDecks } from '@/features/decks/api'
import { DeckCard } from '@/features/decks/components/deck-card'
import { useQuizzes } from '@/features/quizzes/api'

export default function DashboardPage() {
  const decks = useDecks()
  const quizzes = useQuizzes()

  const deckList = decks.data ?? []
  const stats = [
    { label: 'Bộ từ vựng', value: deckList.length, loading: decks.isPending },
    { label: 'Tổng số từ', value: deckList.reduce((sum, d) => sum + (d.card_count ?? 0), 0), loading: decks.isPending },
    { label: 'Câu hỏi trắc nghiệm', value: (quizzes.data ?? []).reduce((sum, q) => sum + (q.question_count ?? 0), 0), loading: quizzes.isPending },
  ]

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-6 rounded-2xl border bg-sidebar p-7 sm:p-12">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-4xl leading-[1.08] sm:text-5xl">Học từ chính tài liệu của bạn.</h1>
          <p className="text-lg text-foreground/80">
            Tải lên giáo trình, đề cương hay ảnh chụp — AI tạo flashcard, bài tập và bộ câu hỏi để bạn ôn ngay.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="lg">
            <Link to="/decks/create">
              <CloudUpload />
              Tạo bộ từ vựng
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/quizzes/create">
              <ListChecks />
              Tạo bộ câu hỏi
            </Link>
          </Button>
        </div>
      </section>

      <section aria-label="Thống kê" className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-0.5 rounded-xl border bg-card px-5 py-4">
            <span className="font-heading text-4xl font-semibold tabular-nums">{s.loading ? '—' : s.value.toLocaleString('vi-VN')}</span>
            <span className="text-sm text-muted-foreground">{s.label}</span>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl">Bộ từ gần đây</h2>
          {deckList.length > 0 && (
            <Button asChild variant="ghost" size="sm">
              <Link to="/decks">Xem tất cả</Link>
            </Button>
          )}
        </div>

        <ErrorAlert error={decks.error} />
        {decks.isPending ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : deckList.length === 0 ? (
          !decks.error && (
            <EmptyState icon={Layers} title="Chưa có bộ từ nào" description="Tải tài liệu lên để AI tạo flashcard cho bạn.">
              <Button asChild>
                <Link to="/decks/create">Tạo bằng AI</Link>
              </Button>
            </EmptyState>
          )
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
            {deckList.slice(0, 6).map((deck) => (
              <DeckCard key={deck.id} deck={deck} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
