import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorAlert } from '@/components/common/error-alert'
import { PageHeader } from '@/components/common/page-header'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { ResultCard } from '@/components/common/result-card'
import { useDeck } from '@/features/decks/api'
import { useFlashcards } from '@/features/flashcards/api'
import type { Exercise, ExerciseType, Flashcard } from '@/types/api'
import { useExercises } from '../api'
import { buildExercises } from '../build-exercises'
import { ExerciseCard } from '../components/exercise-card'
import { ExerciseSetup } from '../components/exercise-setup'

interface Session {
  items: Exercise[]
  index: number
  score: number
  done: boolean
}

export default function ExercisePage() {
  const { deckId = '' } = useParams()
  const deck = useDeck(deckId)
  const cards = useFlashcards(deckId)
  const exercises = useExercises(deckId)
  const [session, setSession] = useState<Session | null>(null)

  if (cards.isPending || exercises.isPending) return <PageSkeleton cards={1} />

  const cardList = cards.data ?? []
  const total = session?.items.length ?? 0

  const start = (type: ExerciseType, chosen: Flashcard[]) =>
    setSession({ items: buildExercises(type, chosen, cardList, exercises.data ?? []), index: 0, score: 0, done: false })

  const next = (correct: boolean) =>
    setSession((s) => {
      if (!s) return s
      const score = s.score + (correct ? 1 : 0)
      return s.index >= s.items.length - 1 ? { ...s, score, done: true } : { ...s, score, index: s.index + 1 }
    })

  const renderBody = () => {
    if (cardList.length === 0) {
      return (
        <EmptyState title="Chưa có từ vựng" description="Thêm từ vào bộ này trước khi luyện tập.">
          <Button asChild>
            <Link to={`/study/${deckId}`}>Thêm từ vựng</Link>
          </Button>
        </EmptyState>
      )
    }
    if (!session) return <ExerciseSetup cards={cardList} onStart={start} />
    if (total === 0) {
      return (
        <EmptyState title="Không tạo được câu hỏi" description="Hãy chọn dạng bài khác hoặc thêm nhiều từ hơn.">
          <Button onClick={() => setSession(null)}>Chọn lại</Button>
        </EmptyState>
      )
    }
    if (session.done) {
      return (
        <ResultCard score={session.score} total={total}>
          <Button onClick={() => setSession(null)}>
            <RotateCcw />
            Luyện tập lại
          </Button>
          <Button asChild variant="outline">
            <Link to={`/study/${deckId}`}>Về flashcard</Link>
          </Button>
        </ResultCard>
      )
    }
    const item = session.items[session.index]
    return <ExerciseCard key={item.id} exercise={item} isLast={session.index === total - 1} onNext={next} />
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      <div className="flex flex-col gap-3.5">
        <PageHeader
          back={{ to: `/study/${deckId}`, label: deck.data?.name ?? 'Bộ từ' }}
          title="Luyện tập"
          actions={
            session &&
            !session.done && (
              <Badge variant="secondary" className="h-7 px-3 text-sm">
                Câu {session.index + 1} / {total}
              </Badge>
            )
          }
        />
        {session && total > 0 && <Progress value={((session.done ? total : session.index) / total) * 100} className="h-1.5 [&>*]:bg-brand" />}
      </div>

      <ErrorAlert error={cards.error ?? exercises.error} />
      {renderBody()}
    </div>
  )
}
