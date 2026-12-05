import type { Exercise, ExerciseType, Flashcard } from '@/types/api'

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function parseOptions(options: Exercise['options']): string[] {
  if (!options) return []
  if (Array.isArray(options)) return options
  try {
    const parsed: unknown = JSON.parse(options)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

const meaningOf = (card: Flashcard) => card.definition || card.translation || card.word

/**
 * A practice session for the chosen words: AI-generated exercises when the deck has them,
 * otherwise exercises built locally from the flashcards.
 */
export function buildExercises(type: ExerciseType, chosen: Flashcard[], allCards: Flashcard[], aiExercises: Exercise[]): Exercise[] {
  const fromAi = aiExercises.filter((ex) => ex.type === type && chosen.some((c) => ex.question.includes(c.word)))
  if (fromAi.length > 0) return shuffle(fromAi).slice(0, chosen.length * 2)

  return shuffle(chosen).map((card, i) => {
    if (type === 'multiple_choice') {
      const distractors = shuffle(allCards.filter((c) => c.id !== card.id))
        .slice(0, 3)
        .map(meaningOf)
      return {
        id: `local-${i}`,
        type,
        question: `“${card.word}” nghĩa là gì?`,
        options: shuffle([...new Set([meaningOf(card), ...distractors])]),
        correct_answer: meaningOf(card),
      }
    }
    return {
      id: `local-${i}`,
      type,
      question: `Từ nào có nghĩa: “${card.translation || card.definition || ''}”?`,
      options: null,
      correct_answer: card.word,
    }
  })
}
