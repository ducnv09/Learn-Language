import { Link } from 'react-router-dom'
import { CalendarCheck, CloudUpload, Layers, ListChecks, Repeat } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { useDecks } from '@/features/decks/api'
import { DeckCard } from '@/features/decks/components/deck-card'
import { useReviewCounts } from '@/features/flashcards/api'
import { useQuizzes } from '@/features/quizzes/api'

/** "Hôm nay cần ôn: N từ" — opens a review of every card due today. */
function DueToday() {
  const counts = useReviewCounts()
  const c = counts.data
  if (counts.isPending) return <Skeleton className="h-28 rounded-2xl" />
  if (!c) return <ErrorAlert error={counts.error} />

  const parts = [c.due && `${c.due} từ đến hạn`, c.new && `${c.new} từ mới`, c.reviewed_today && `đã ôn ${c.reviewed_today} lượt hôm nay`].filter(Boolean)
  return (
    <section aria-label="Ôn tập hôm nay" className="flex flex-wrap items-center gap-5 rounded-2xl border bg-card p-6 shadow-xs sm:p-7">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong" aria-hidden>
        {c.total ? <Repeat className="size-5.5" /> : <CalendarCheck className="size-5.5" />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-2xl">
          {c.total ? (
            <>
              Hôm nay cần ôn: <span className="text-brand-strong tabular-nums">{c.total.toLocaleString('vi-VN')}</span> từ
            </>
          ) : (
            'Hôm nay bạn đã ôn xong'
          )}
        </h2>
        <p className="text-sm text-muted-foreground">
          {parts.length ? parts.join(' · ') : 'Thêm bộ từ vựng để bắt đầu ôn tập theo lịch.'}
        </p>
      </div>
      {c.total > 0 && (
        <Button asChild size="lg">
          <Link to="/review">Ôn ngay</Link>
        </Button>
      )}
    </section>
  )
}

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

      <DueToday />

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
