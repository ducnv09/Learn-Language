import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AnswerOption, type AnswerState } from '@/components/common/answer-option'
import { FeedbackPanel } from '@/components/common/feedback-panel'
import type { Exercise } from '@/types/api'
import { parseOptions } from '../build-exercises'

const normalize = (s: string) => s.trim().toLowerCase()

interface ExerciseCardProps {
  exercise: Exercise
  isLast: boolean
  onNext: (correct: boolean) => void
}

/** One exercise; remount (key) for each new exercise. */
export function ExerciseCard({ exercise, isLast, onNext }: ExerciseCardProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const isChoice = exercise.type === 'multiple_choice'
  const options = isChoice ? parseOptions(exercise.options) : []
  const isCorrect = isChoice ? selected === exercise.correct_answer : normalize(answer) === normalize(exercise.correct_answer)
  const canSubmit = isChoice ? selected !== null : answer.trim() !== ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (canSubmit) setSubmitted(true)
  }

  const stateOf = (option: string): AnswerState => {
    if (!submitted) return option === selected ? 'selected' : 'idle'
    if (option === exercise.correct_answer) return 'correct'
    return option === selected ? 'wrong' : 'idle'
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 rounded-2xl border bg-card p-6 shadow-xs sm:p-9">
      <Badge className="bg-brand-soft text-brand-ink">{isChoice ? 'Trắc nghiệm' : 'Điền từ'}</Badge>
      <h2 className="text-2xl leading-snug font-medium">{exercise.question}</h2>

      {isChoice ? (
        <div className="flex flex-col gap-2.5">
          {options.map((option, i) => (
            <AnswerOption key={i} index={i} state={stateOf(option)} disabled={submitted} onClick={() => setSelected(option)}>
              {option}
            </AnswerOption>
          ))}
        </div>
      ) : (
        <Input
          aria-label="Câu trả lời"
          placeholder="Nhập từ còn thiếu…"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={submitted}
          autoFocus
          autoComplete="off"
          className="h-12 text-base"
        />
      )}

      {submitted && (
        <FeedbackPanel correct={isCorrect} title={isCorrect ? 'Chính xác!' : 'Chưa đúng.'}>
          {!isCorrect && (
            <>
              Đáp án đúng: <strong>{exercise.correct_answer}</strong>
            </>
          )}
        </FeedbackPanel>
      )}

      <div className="flex justify-end">
        {submitted ? (
          <Button type="button" onClick={() => onNext(isCorrect)} autoFocus>
            {isLast ? 'Xem kết quả' : 'Câu tiếp theo'}
            <ArrowRight />
          </Button>
        ) : (
          <Button type="submit" disabled={!canSubmit}>
            Kiểm tra
          </Button>
        )}
      </div>
    </form>
  )
}
