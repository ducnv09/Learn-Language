import { useState } from 'react'
import type { Question } from '@/types/api'

export interface Answer {
  selected: number[]
  isCorrect: boolean
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((v) => b.includes(v))

/**
 * State of one pass through a quiz. Checked answers are kept per question, so going back
 * shows the earlier result and a question that was answered never has to be answered again.
 */
export function useQuizSession(questions: Question[]) {
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState<number[]>([]) // selection on an unanswered multi-choice question
  const [answers, setAnswers] = useState<Record<number, Answer>>({})
  const [finished, setFinished] = useState(false)

  const question = questions[index] as Question | undefined
  const answer = answers[index] as Answer | undefined
  const isMultiple = question?.question_type === 'MULTIPLE_CHOICE'
  const answeredCount = Object.keys(answers).length
  const correctCount = Object.values(answers).filter((a) => a.isCorrect).length
  const firstUnanswered = questions.findIndex((_, i) => !answers[i])
  /** Furthest question the user may jump to: everything answered plus the next one. */
  const reachable = firstUnanswered === -1 ? questions.length - 1 : firstUnanswered

  const goTo = (i: number) => {
    setIndex(i)
    setDraft([])
  }

  const check = (choice: number[]) => {
    if (!question || answer) return
    setAnswers((prev) => ({ ...prev, [index]: { selected: choice, isCorrect: sameSet(choice, question.correct_answers) } }))
  }

  /** Single choice is checked immediately; multiple choice toggles the draft until `checkDraft`. */
  const pick = (option: number) => {
    if (answer) return
    if (!isMultiple) return check([option])
    setDraft((d) => (d.includes(option) ? d.filter((x) => x !== option) : [...d, option]))
  }

  const next = () => {
    if (!answer) return
    if (index < questions.length - 1) goTo(index + 1)
    else setFinished(true)
  }

  return {
    index,
    question,
    answer,
    answers,
    isMultiple,
    selected: answer?.selected ?? draft,
    draft,
    answeredCount,
    correctCount,
    reachable,
    finished,
    goTo,
    pick,
    checkDraft: () => draft.length > 0 && check(draft),
    next,
    prev: () => index > 0 && goTo(index - 1),
    review: () => {
      setFinished(false)
      goTo(0)
    },
    restart: () => {
      setAnswers({})
      setFinished(false)
      goTo(0)
    },
  }
}
