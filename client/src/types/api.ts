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
