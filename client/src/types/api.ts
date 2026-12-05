/** Shapes returned by the LearnLang API (server/src/modules/*). */

export type Id = number

export interface Deck {
  id: Id
  name: string
  description: string | null
  card_count?: number
  created_at: string
  updated_at: string
}

export interface Flashcard {
  id: Id
  deck_id: Id
  word: string
  definition: string | null
  translation: string | null
  pronunciation: string | null
  example_sentence: string | null
  created_at: string
}

export type FlashcardInput = Pick<Flashcard, 'word'> &
  Partial<Pick<Flashcard, 'definition' | 'translation' | 'pronunciation' | 'example_sentence'>>

export type ExerciseType = 'multiple_choice' | 'fill_blank'

export interface Exercise {
  id: Id | string
  type: ExerciseType
  question: string
  /** JSON-encoded string from the DB or an array for locally built exercises. */
  options: string[] | string | null
  correct_answer: string
}

export interface QuizBank {
  id: Id
  title: string
  description: string | null
  question_count?: number
  created_at: string
  updated_at: string
}

export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE'

export interface Question {
  id: Id
  quiz_bank_id: Id
  question_text: string
  options: string[]
  correct_answers: number[]
  explanation: string | null
  question_type: QuestionType
}

export type QuestionInput = Pick<Question, 'question_text' | 'options' | 'correct_answers'> & { explanation: string }

export interface UploadedFile {
  id: Id
  original_name: string
  file_type: string
  file_size: number
}

export interface UploadResponse {
  message: string
  files: UploadedFile[]
}

export interface GenerateDeckResponse {
  deck: Deck
  flashcards_count: number
  exercises_count: number
}

export interface GenerateQuizResponse {
  quizBank: QuizBank
  questions_count: number
}

/** FSRS card state: 0 new, 1 learning, 2 review, 3 relearning. */
export type ReviewState = 0 | 1 | 2 | 3

/** 1 Again (Quên), 2 Hard (Khó), 3 Good (Được), 4 Easy (Dễ). */
export type ReviewRating = 1 | 2 | 3 | 4

export interface CardSchedule {
  due: string
  state: ReviewState
  reps: number
  lapses: number
  scheduled_days: number
}

/** A card in the study queue; `intervals` = seconds until it is due again after each rating. */
export interface ReviewItem extends Flashcard {
  review: CardSchedule | null
  intervals: Record<ReviewRating, number>
}

export interface ReviewRateResult {
  flashcard_id: Id
  rating: ReviewRating
  review: CardSchedule
  /** The card comes back before today ends (learning steps), so it stays in the session. */
  due_today: boolean
  intervals: Record<ReviewRating, number>
}

export interface DeckDueCount {
  deck_id: Id
  due: number
  new: number
  total: number
}

export interface ReviewCounts {
  /** Cards already learned that are due today. */
  due: number
  /** New cards available today (capped by `new_per_day`). */
  new: number
  total: number
  reviewed_today: number
  new_per_day: number
  decks: DeckDueCount[]
}

export interface QuizAnswerRecord {
  question_id: Id
  /** Indexes into the question's original option order. */
  selected: number[]
  is_correct: boolean
}

export type QuizAttemptMode = 'all' | 'wrong'

export interface QuizAttempt {
  id: Id
  quiz_bank_id: Id
  mode: QuizAttemptMode
  question_ids: Id[]
  /** question id → option order shown (only when options are shuffled). */
  option_orders: Record<string, number[]>
  started_at: string
  finished_at: string | null
  answers: QuizAnswerRecord[]
}

export interface QuizProgress {
  /** Unfinished attempt to resume, if any. */
  attempt: QuizAttempt | null
  /** question id → whether its latest answer was correct. */
  last_results: Record<string, boolean>
}

export interface StartAttemptInput {
  mode: QuizAttemptMode
  shuffle_questions: boolean
  shuffle_options: boolean
}
