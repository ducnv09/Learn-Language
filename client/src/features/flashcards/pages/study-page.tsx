import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, GraduationCap, Pencil, Repeat, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { useDeck } from '@/features/decks/api'
import { prefetchExercise } from '@/features/exercises/api'
import { useFlashcards, useReviewCounts } from '../api'
import { FlashcardView } from '../components/flashcard-view'

// The drag-and-drop editor is only downloaded when the user opens it.
const CardManager = lazy(() => import('../components/card-manager'))

export default function StudyPage() {
  const { deckId = '' } = useParams()
  const deck = useDeck(deckId)
  const cards = useFlashcards(deckId)
  const [index, setIndex] = useState(0)
  const [managing, setManaging] = useState(false)
  const dueCount = useReviewCounts().data?.decks.find((d) => String(d.deck_id) === deckId)?.total ?? 0

  const list = cards.data ?? []
  const current = Math.min(index, Math.max(list.length - 1, 0))

  useEffect(() => {
    if (managing) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, list.length - 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [managing, list.length])

  if (cards.isPending) return <PageSkeleton cards={1} />

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      <PageHeader
        back={{ to: '/decks', label: 'Bộ từ vựng' }}
        title={deck.data?.name ?? 'Bộ từ'}
        description={`${list.length} từ`}
        actions={
          <>
            <Button variant={managing ? 'default' : 'outline'} onClick={() => setManaging((m) => !m)}>
              <Pencil />
              {managing ? 'Xong' : 'Quản lý từ'}
            </Button>
            {!managing && dueCount > 0 && (
              <Button asChild>
                <Link to={`/review/${deckId}`}>
                  <Repeat />
                  Ôn tập ({dueCount})
                </Link>
              </Button>
            )}
            {!managing && list.length > 0 && (
              <Button asChild variant="outline" onMouseEnter={() => prefetchExercise(deckId)}>
                <Link to={`/exercise/${deckId}`}>
                  <GraduationCap />
                  Luyện tập
                </Link>
              </Button>
            )}
          </>
        }
      />

      <ErrorAlert error={cards.error} />

      {managing ? (
        <Suspense fallback={<Skeleton className="h-60 rounded-xl" />}>
          <CardManager deckId={deckId} cards={list} />
        </Suspense>
      ) : list.length === 0 ? (
        !cards.error && (
          <EmptyState title="Bộ này chưa có từ nào" description="Thêm từ thủ công hoặc tải tài liệu lên để AI tạo flashcard.">
            <Button onClick={() => setManaging(true)}>Thêm từ</Button>
            <Button asChild variant="outline">
              <Link to="/decks/create">Tạo bộ mới bằng AI</Link>
            </Button>
          </EmptyState>
        )
      ) : (
        <section aria-label="Flashcard" className="flex flex-col gap-5">
          <div className="flex items-center gap-3.5">
            <Progress value={((current + 1) / list.length) * 100} className="h-1.5 [&>*]:bg-brand" />
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {current + 1} / {list.length}
            </span>
          </div>

          <FlashcardView key={list[current].id} card={list[current]} />

          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" onClick={() => setIndex(current - 1)} disabled={current === 0}>
              <ArrowLeft />
              Trước
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setIndex(0)} aria-label="Học lại từ đầu">
                  <RotateCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Học lại từ đầu</TooltipContent>
            </Tooltip>
            <Button onClick={() => setIndex(current + 1)} disabled={current === list.length - 1}>
              Tiếp
              <ArrowRight />
            </Button>
          </div>
          <p className="text-center text-sm text-muted-foreground">Mẹo: dùng phím ← → để chuyển thẻ.</p>
        </section>
      )}
    </div>
  )
}
