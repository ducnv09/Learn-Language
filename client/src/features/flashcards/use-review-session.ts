import { useState } from 'react'
import { toast } from 'sonner'
import type { ReviewItem, ReviewRating } from '@/types/api'
import { useRateCard } from './api'

/**
 * One review session over a queue fetched at the start. Rating a card removes it; if the server
 * says it is due again today (a learning step of a few minutes), it goes back to the end of the queue.
 */
export function useReviewSession(initial: ReviewItem[]) {
  const [queue, setQueue] = useState(initial)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const [ratings, setRatings] = useState<Record<ReviewRating, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 })
  const rateCard = useRateCard()

  const [saving, setSaving] = useState(0) // ratings still being saved

  const current = queue[0] as ReviewItem | undefined

  const rate = (rating: ReviewRating) => {
    if (!current || !flipped) return
    const card = current
    // Move on at once; the request finishes in the background, so fast raters are never blocked.
    setQueue((q) => q.slice(1))
    setFlipped(false)
    setSaving((n) => n + 1)
    // mutateAsync, not mutate: per-call callbacks of `mutate` only run for the latest call.
    rateCard
      .mutateAsync({ id: card.id, rating })
      .then((res) => {
        setReviewed((n) => n + 1)
        setRatings((r) => ({ ...r, [rating]: r[rating] + 1 }))
        if (res.due_today) setQueue((q) => [...q, { ...card, review: res.review, intervals: res.intervals }])
      })
      .catch((err: Error) => {
        toast.error(`Chưa lưu được đánh giá: ${err.message}`)
        setQueue((q) => [card, ...q]) // show it again so the rating can be retried
      })
      .finally(() => setSaving((n) => n - 1))
  }

  return {
    current,
    remaining: queue.length,
    newRemaining: queue.filter((c) => !c.review).length,
    flipped,
    flip: () => current && setFlipped((f) => !f),
    rate,
    reviewed,
    ratings,
    done: !current && saving === 0,
  }
}
