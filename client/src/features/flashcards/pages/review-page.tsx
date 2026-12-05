import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { useDecks } from '@/features/decks/api'
import { cn } from '@/lib/utils'
import type { ReviewItem, ReviewRating } from '@/types/api'
import { useReviewQueue } from '../api'
import { FlashcardView } from '../components/flashcard-view'
import { formatInterval } from '../format-interval'
import { useReviewSession } from '../use-review-session'

const RATINGS: { rating: ReviewRating; label: string; className: string }[] = [
  { rating: 1, label: 'Quên', className: 'border-danger/40 bg-danger-soft text-danger-ink hover:border-danger' },
  { rating: 2, label: 'Khó', className: 'border-input bg-muted text-foreground hover:border-foreground/40' },
  { rating: 3, label: 'Được', className: 'border-success/40 bg-success-soft text-success-ink hover:border-success' },
  { rating: 4, label: 'Dễ', className: 'border-brand/40 bg-brand-soft text-brand-ink hover:border-brand' },
]

const STATE_LABEL = ['Từ mới', 'Đang học', 'Ôn lại', 'Học lại'] as const

/** Review of due cards: all decks at /review, one deck at /review/:deckId. */
export default function ReviewPage() {
  const { deckId } = useParams()
  const decks = useDecks()
  const queue = useReviewQueue(deckId)

  const deckName = decks.data?.find((d) => String(d.id) === deckId)?.name
  const back = deckId ? { to: `/study/${deckId}`, label: deckName ?? 'Bộ từ' } : { to: '/', label: 'Tổng quan' }
  const title = deckId ? `Ôn tập: ${deckName ?? 'bộ từ'}` : 'Ôn tập hôm nay'

  if (queue.isPending) return <PageSkeleton cards={1} />

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      {queue.error ? (
        <>
          <PageHeader back={back} title={title} />
          <ErrorAlert error={queue.error} />
        </>
      ) : (
        // Keyed by the fetch time so reopening the page starts a fresh session.
        <ReviewSession key={queue.dataUpdatedAt} items={queue.data} back={back} title={title} deckId={deckId} />
      )}
    </div>
  )
}

interface ReviewSessionProps {
  items: ReviewItem[]
  back: { to: string; label: string }
  title: string
  deckId?: string
}

function ReviewSession({ items, back, title, deckId }: ReviewSessionProps) {
  const s = useReviewSession(items)

  // Keyboard: Space/Enter flips, 1–4 rate once the answer is shown. A ref keeps the listener stable.
  const session = useRef(s)
  useEffect(() => {
    session.current = s
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { current, flipped, flip, rate } = session.current
      if (!current || e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === ' ' || e.key === 'Enter') flip()
      else if (flipped && ['1', '2', '3', '4'].includes(e.key)) rate(Number(e.key) as ReviewRating)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (s.done) {
    const studyMore = deckId ? `/study/${deckId}` : '/decks'
    return (
      <>
        <PageHeader back={back} title={title} />
        <EmptyState
          icon={CalendarCheck}
          title={s.reviewed ? 'Xong phần ôn hôm nay!' : 'Hôm nay không có từ nào cần ôn'}
          description={
            s.reviewed
              ? `Bạn đã ôn ${s.reviewed} lượt: ${s.ratings[1]} quên · ${s.ratings[2]} khó · ${s.ratings[3]} được · ${s.ratings[4]} dễ. Các từ sẽ quay lại đúng lúc bạn sắp quên.`
              : 'Mỗi ngày có tối đa 20 từ mới; từ đã học sẽ quay lại khi đến hạn.'
          }
        >
          <Button asChild>
            <Link to="/">Về tổng quan</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={studyMore}>{deckId ? 'Xem lại cả bộ' : 'Bộ từ vựng'}</Link>
          </Button>
        </EmptyState>
      </>
    )
  }

  const card = s.current
  return (
    <>
      <PageHeader
        back={back}
        title={title}
        actions={
          <span className="text-sm text-muted-foreground tabular-nums">
            Còn {s.remaining} thẻ{s.newRemaining ? ` · ${s.newRemaining} từ mới` : ''} · đã ôn {s.reviewed}
          </span>
        }
      />

      {card ? (
        <section aria-label="Thẻ ôn tập" className="flex flex-col gap-5">
          <span className="self-start rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">
            {STATE_LABEL[card.review?.state ?? 0]}
            {card.review?.lapses ? ` · quên ${card.review.lapses} lần` : ''}
          </span>

          <FlashcardView
            key={`${card.id}-${card.review?.reps ?? 0}`}
            card={card}
            flipped={s.flipped}
            onFlip={s.flip}
            hint="Bấm, Space hoặc Enter để xem nghĩa"
          />

          {s.flipped ? (
            <div role="group" aria-label="Bạn nhớ từ này thế nào?" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {RATINGS.map(({ rating, label, className }) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => s.rate(rating)}
                  className={cn(
                    'flex flex-col items-center gap-0.5 rounded-xl border px-3 py-3 transition-colors',
                    className,
                  )}
                >
                  <span className="font-semibold">{label}</span>
                  <span className="text-sm tabular-nums opacity-80">{formatInterval(card.intervals[rating])}</span>
                  <kbd className="hidden font-sans text-xs opacity-60 sm:inline">phím {rating}</kbd>
                </button>
              ))}
            </div>
          ) : (
            <Button size="lg" className="self-center" onClick={s.flip}>
              Xem nghĩa
            </Button>
          )}
          <p className="text-center text-sm text-muted-foreground">
            Thời gian dưới mỗi nút là lúc từ quay lại. Chọn thật lòng: quên thì ôn sớm, dễ thì giãn xa.
          </p>
        </section>
      ) : (
        <p className="text-center text-muted-foreground">Đang lưu…</p>
      )}
    </>
  )
}
