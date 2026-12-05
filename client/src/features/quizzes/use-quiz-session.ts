import { useState } from 'react'
import type { Id, Question, QuizAnswerRecord, QuizAttempt } from '@/types/api'

export interface Answer {
  /** Indexes into the question's original option order (what the server stores). */
  selected: number[]
  isCorrect: boolean
}

/** A question as shown in this attempt: `order[shown position] = original option index`. */
export interface SessionQuestion {
  question: Question
  order: number[]
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((v) => b.includes(v))

/** The attempt's questions in its order, with its option order (identity when not shuffled). */
export function sessionQuestions(attempt: QuizAttempt, questions: Question[]): SessionQuestion[] {
  const byId = new Map(questions.map((q) => [q.id, q]))
  return attempt.question_ids.flatMap((id) => {
    const question = byId.get(id)
    if (!question) return [] // removed by an edit since the attempt started
    const order = attempt.option_orders[String(id)]
    const valid = order && order.length === question.options.length
    return [{ question, order: valid ? order : question.options.map((_, i) => i) }]
  })
}

export const answersFromRecords = (records: QuizAnswerRecord[]): Record<Id, Answer> =>
  Object.fromEntries(records.map((r) => [r.question_id, { selected: r.selected, isCorrect: r.is_correct }]))

interface SessionOptions {
  /** Persist an answer; resolve with the server's verdict, reject to undo it. */
  onAnswer?: (questionId: Id, selected: number[]) => Promise<QuizAnswerRecord>
  /** Called by `next` on the last question. */
  onFinish: (answers: Record<Id, Answer>) => void
}

/**
 * State of one pass through a quiz. Answers are kept per question (and saved on the server),
 * so going back shows the earlier result, and a reload resumes where the user left off.
 */
export function useQuizSession(items: SessionQuestion[], initialAnswers: Record<Id, Answer>, { onAnswer, onFinish }: SessionOptions) {
  const [answers, setAnswers] = useState(initialAnswers)
  const [index, setIndex] = useState(() => {
    const firstOpen = items.findIndex((it) => !initialAnswers[it.question.id])
    return firstOpen === -1 ? Math.max(items.length - 1, 0) : firstOpen
  })
  const [draft, setDraft] = useState<number[]>([]) // shown positions picked on an unanswered multi-choice question

  const item = items[index] as SessionQuestion | undefined
  const question = item?.question
  const answer = question ? answers[question.id] : undefined
  const isMultiple = question?.question_type === 'MULTIPLE_CHOICE'
  const answersByIndex: Record<number, Answer> = {}
  items.forEach((it, i) => {
    const a = answers[it.question.id]
    if (a) answersByIndex[i] = a
  })
  const answeredCount = Object.keys(answersByIndex).length
  const correctCount = Object.values(answersByIndex).filter((a) => a.isCorrect).length
  const firstUnanswered = items.findIndex((it) => !answers[it.question.id])
  /** Furthest question the user may jump to: everything answered plus the next one. */
  const reachable = firstUnanswered === -1 ? items.length - 1 : firstUnanswered

  const goTo = (i: number) => {
    setIndex(i)
    setDraft([])
  }

  const check = (shown: number[]) => {
    if (!item || !question || answer) return
    const selected = shown.map((i) => item.order[i])
    const id = question.id
    setAnswers((prev) => ({ ...prev, [id]: { selected, isCorrect: sameSet(selected, question.correct_answers) } }))
    onAnswer?.(id, selected).then(
      (saved) => setAnswers((prev) => ({ ...prev, [id]: { selected: saved.selected, isCorrect: saved.is_correct } })),
      () =>
        setAnswers((prev) => {
          const rest = { ...prev }
          delete rest[id]
          return rest
        }),
    )
  }

  /** Single choice is checked immediately; multiple choice toggles the draft until `checkDraft`. */
  const pick = (shownIndex: number) => {
    if (answer) return
    if (!isMultiple) return check([shownIndex])
    setDraft((d) => (d.includes(shownIndex) ? d.filter((x) => x !== shownIndex) : [...d, shownIndex]))
  }

  const next = () => {
    if (!answer) return
    if (index < items.length - 1) goTo(index + 1)
    else onFinish(answers)
  }

  return {
    index,
    total: items.length,
    question,
    /** Original option index shown at each position. */
    order: item?.order ?? [],
    answer,
    answersByIndex,
    isMultiple,
    /** Shown positions that are selected (from the answer once checked, else the draft). */
    selected: answer && item ? answer.selected.map((o) => item.order.indexOf(o)) : draft,
    draft,
    answeredCount,
    correctCount,
    reachable,
    goTo,
    pick,
    checkDraft: () => draft.length > 0 && check(draft),
    next,
    prev: () => index > 0 && goTo(index - 1),
  }
}
