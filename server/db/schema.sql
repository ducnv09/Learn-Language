-- ============================================
-- LearnLang - database schema
-- Idempotent: run by the server on every start (src/core/db.js `migrate`)
-- and by docker compose when the local Postgres volume is first created.
-- ============================================

CREATE TABLE IF NOT EXISTS decks (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS flashcards (
  id SERIAL PRIMARY KEY,
  deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
  word VARCHAR(255) NOT NULL,
  definition TEXT,
  translation TEXT,
  pronunciation VARCHAR(255),
  example_sentence TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS uploaded_files (
  id SERIAL PRIMARY KEY,
  deck_id INTEGER REFERENCES decks(id) ON DELETE SET NULL,
  original_name VARCHAR(255),
  minio_key VARCHAR(500),
  file_type VARCHAR(50),
  file_size BIGINT,
  status VARCHAR(50) DEFAULT 'uploaded',
  uploaded_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exercises (
  id SERIAL PRIMARY KEY,
  flashcard_id INTEGER REFERENCES flashcards(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  question TEXT NOT NULL,
  options JSONB,
  correct_answer TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_banks (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  quiz_bank_id INTEGER REFERENCES quiz_banks(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answers JSONB NOT NULL,
  explanation TEXT,
  question_type VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- What generation needs from an upload, kept until it has run (then set to NULL):
-- image bytes in `content`, or the document's extracted text in `text_content`.
ALTER TABLE uploaded_files ADD COLUMN IF NOT EXISTS content BYTEA;
ALTER TABLE uploaded_files ADD COLUMN IF NOT EXISTS text_content TEXT;

-- Foreign-key lookups used by every list/detail query
CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_exercises_flashcard_id ON exercises(flashcard_id);
CREATE INDEX IF NOT EXISTS idx_questions_quiz_bank_id ON questions(quiz_bank_id);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_deck_id ON uploaded_files(deck_id);

-- ============================================
-- Spaced repetition (FSRS, see src/modules/reviews)
-- ============================================

-- Scheduling state of a flashcard that has been reviewed at least once.
-- A flashcard without a row is "new". Field names follow ts-fsrs's Card.
CREATE TABLE IF NOT EXISTS card_reviews (
  flashcard_id INTEGER PRIMARY KEY REFERENCES flashcards(id) ON DELETE CASCADE,
  due TIMESTAMPTZ NOT NULL,
  stability DOUBLE PRECISION NOT NULL,
  difficulty DOUBLE PRECISION NOT NULL,
  scheduled_days INTEGER NOT NULL DEFAULT 0,
  learning_steps INTEGER NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  state SMALLINT NOT NULL DEFAULT 0, -- 0 new, 1 learning, 2 review, 3 relearning
  last_review TIMESTAMPTZ
);

-- One row per rating, kept for statistics and future re-optimisation of FSRS parameters.
-- `state`, `due`, `stability`, `difficulty` are the card's values *before* this review.
CREATE TABLE IF NOT EXISTS review_logs (
  id SERIAL PRIMARY KEY,
  flashcard_id INTEGER NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL, -- 1 again, 2 hard, 3 good, 4 easy
  state SMALLINT NOT NULL,
  due TIMESTAMPTZ NOT NULL,
  stability DOUBLE PRECISION NOT NULL,
  difficulty DOUBLE PRECISION NOT NULL,
  scheduled_days INTEGER NOT NULL DEFAULT 0,
  learning_steps INTEGER NOT NULL DEFAULT 0,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_card_reviews_due ON card_reviews(due);
CREATE INDEX IF NOT EXISTS idx_review_logs_reviewed_at ON review_logs(reviewed_at);
CREATE INDEX IF NOT EXISTS idx_review_logs_flashcard_id ON review_logs(flashcard_id);

-- ============================================
-- Quiz progress
-- ============================================

-- One pass through a quiz bank. `question_ids` is the order shown (maybe shuffled, maybe only
-- the questions answered wrong last time); `option_orders` maps question id → shown option order.
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id SERIAL PRIMARY KEY,
  quiz_bank_id INTEGER NOT NULL REFERENCES quiz_banks(id) ON DELETE CASCADE,
  mode VARCHAR(20) NOT NULL DEFAULT 'all', -- 'all' | 'wrong'
  question_ids JSONB NOT NULL,
  option_orders JSONB NOT NULL DEFAULT '{}',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

-- Answers are tied to question rows: saving a quiz replaces its questions (new ids),
-- and ON DELETE CASCADE drops the history of the removed ones.
CREATE TABLE IF NOT EXISTS quiz_answers (
  attempt_id INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected JSONB NOT NULL, -- original option indexes
  is_correct BOOLEAN NOT NULL,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_bank ON quiz_attempts(quiz_bank_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_question ON quiz_answers(question_id);
