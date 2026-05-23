-- NabdEd Medical English Lab — Supabase Schema
-- Run this script in your Supabase SQL Editor

-- ── 1. PROFILES ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher')),
  xp_points   INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  b2_progress INTEGER NOT NULL DEFAULT 0 CHECK (b2_progress BETWEEN 0 AND 100),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 2. MEDICAL DICTIONARY ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS medical_dictionary (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word        TEXT NOT NULL,
  phonetic    TEXT,
  prefix      TEXT DEFAULT '',
  root        TEXT DEFAULT '',
  suffix      TEXT DEFAULT '',
  def_en      TEXT NOT NULL,
  def_fr      TEXT NOT NULL,
  audio_url   TEXT,
  category    TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 3. LIBRARY CONTENT ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS library_content (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category        TEXT NOT NULL CHECK (category IN ('Listening', 'Reading')),
  media_type      TEXT NOT NULL CHECK (media_type IN ('YouTube', 'PDF', 'Podcast')),
  title           TEXT NOT NULL,
  url             TEXT NOT NULL,
  description     TEXT,
  ai_summary_json JSONB,   -- stores { en, fr, ar } summaries
  duration        TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 4. FLASHCARDS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS flashcards (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id         UUID REFERENCES medical_dictionary(id) ON DELETE CASCADE,
  front_text      TEXT NOT NULL,
  back_text       TEXT NOT NULL,
  is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  created_by      UUID REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 5. GAME SCORES ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS game_scores (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_type   TEXT NOT NULL CHECK (game_type IN ('Anagram', 'Quiz')),
  score       INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── ROW LEVEL SECURITY ───────────────────────────────────────────────────────

-- Enable RLS on all tables
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_dictionary ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_content   ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcards        ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_scores       ENABLE ROW LEVEL SECURITY;

-- PROFILES: users can read all, but only update their own
CREATE POLICY "profiles_select_all"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- MEDICAL DICTIONARY: all authenticated users can read
CREATE POLICY "dictionary_select_all"
  ON medical_dictionary FOR SELECT USING (auth.role() = 'authenticated');

-- Teachers can insert/update dictionary entries
CREATE POLICY "dictionary_insert_teacher"
  ON medical_dictionary FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'teacher')
  );

CREATE POLICY "dictionary_update_teacher"
  ON medical_dictionary FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'teacher')
  );

-- LIBRARY CONTENT: all authenticated users can read
CREATE POLICY "library_select_all"
  ON library_content FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "library_insert_teacher"
  ON library_content FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'teacher')
  );

-- FLASHCARDS: all authenticated users can read
CREATE POLICY "flashcards_select_all"
  ON flashcards FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "flashcards_insert_auth"
  ON flashcards FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- GAME SCORES: students can read all scores, insert/update only their own
CREATE POLICY "scores_select_all"
  ON game_scores FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "scores_insert_own"
  ON game_scores FOR INSERT WITH CHECK (auth.uid() = student_id);

-- ── AUTO-CREATE PROFILE ON SIGNUP ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New Student'),
    'student'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ── INDEXES ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_game_scores_student_id ON game_scores(student_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_term_id ON flashcards(term_id);
CREATE INDEX IF NOT EXISTS idx_library_category ON library_content(category);
CREATE INDEX IF NOT EXISTS idx_dictionary_word ON medical_dictionary(word);
