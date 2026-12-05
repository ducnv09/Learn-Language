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
