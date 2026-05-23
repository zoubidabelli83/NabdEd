-- 003_curriculum_roles_levels.sql
-- NabdEd structural migration:
-- - unified profiles with role validation + academic metadata
-- - fixed curriculum modules by year
-- - leveled flashcards/anagrams
-- - brief exams
-- - RLS for admin/teacher/student access model

BEGIN;

-- Required extension for UUID generation (safe if already enabled)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1) PROFILES (upgrade existing table instead of dropping)
-- =============================================================================

-- Add missing columns safely
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_validated BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS university TEXT,
  ADD COLUMN IF NOT EXISTS faculty TEXT,
  ADD COLUMN IF NOT EXISTS student_id_number TEXT,
  ADD COLUMN IF NOT EXISTS academic_year TEXT;

-- Ensure full_name exists and remains usable
ALTER TABLE public.profiles
  ALTER COLUMN full_name DROP NOT NULL;

-- Expand role enum/check support to include admin
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'teacher', 'admin'));

-- Academic year allowed set (nullable for teacher/admin)
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_academic_year_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_academic_year_check
  CHECK (
    academic_year IS NULL
    OR academic_year IN ('1st year', '2nd year', '3rd year')
  );

-- Optional uniqueness for student ID when provided
CREATE UNIQUE INDEX IF NOT EXISTS profiles_student_id_number_unique
  ON public.profiles(student_id_number)
  WHERE student_id_number IS NOT NULL;

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_validated ON public.profiles(is_validated);
CREATE INDEX IF NOT EXISTS idx_profiles_academic_year ON public.profiles(academic_year);

-- =============================================================================
-- 2) MODULES (fixed curriculum)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year_level TEXT NOT NULL CHECK (year_level IN ('1st year', '2nd year', '3rd year')),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 3) FLASHCARDS (leveled + module scoped)
-- =============================================================================
-- Existing table may already exist from older schema.
-- We upgrade it to match new architecture.

ALTER TABLE public.flashcards
  ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS difficulty TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Ensure created_by FK references profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints tc
    WHERE tc.constraint_name = 'flashcards_created_by_fkey'
      AND tc.table_schema = 'public'
      AND tc.table_name = 'flashcards'
  ) THEN
    ALTER TABLE public.flashcards
      ADD CONSTRAINT flashcards_created_by_fkey
      FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
END$$;

ALTER TABLE public.flashcards
  DROP CONSTRAINT IF EXISTS flashcards_difficulty_check;

ALTER TABLE public.flashcards
  ADD CONSTRAINT flashcards_difficulty_check
  CHECK (difficulty IS NULL OR difficulty IN ('easy', 'moderate', 'hard'));

CREATE INDEX IF NOT EXISTS idx_flashcards_module_id ON public.flashcards(module_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_difficulty ON public.flashcards(difficulty);
CREATE INDEX IF NOT EXISTS idx_flashcards_created_by ON public.flashcards(created_by);

-- =============================================================================
-- 4) ANAGRAMS (new leveled table)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.anagrams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'moderate', 'hard')),
  scrambled_word TEXT NOT NULL,
  correct_word TEXT NOT NULL,
  hint TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anagrams_module_id ON public.anagrams(module_id);
CREATE INDEX IF NOT EXISTS idx_anagrams_difficulty ON public.anagrams(difficulty);
CREATE INDEX IF NOT EXISTS idx_anagrams_created_by ON public.anagrams(created_by);

-- =============================================================================
-- 5) BRIEF EXAMS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.brief_exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_brief_exams_module_id ON public.brief_exams(module_id);
CREATE INDEX IF NOT EXISTS idx_brief_exams_created_by ON public.brief_exams(created_by);
CREATE INDEX IF NOT EXISTS idx_brief_exams_questions_gin ON public.brief_exams USING GIN (questions_json);

-- =============================================================================
-- 6) MODULE SEED DATA
-- =============================================================================

INSERT INTO public.modules (year_level, name)
VALUES
  -- 1st year
  ('1st year', 'Anatomy'),
  ('1st year', 'Cytology & Histology'),
  ('1st year', 'Embryology'),
  ('1st year', 'General Physiology'),
  ('1st year', 'Biochemistry'),
  ('1st year', 'Biophysics'),
  ('1st year', 'Chemistry'),
  ('1st year', 'Biostatistics & Computer Science'),
  ('1st year', 'Health, Society, and Humanity (SSH)'),

  -- 2nd year
  ('2nd year', 'Cardiovascular & Respiratory Systems'),
  ('2nd year', 'Hematopoietic Organs'),
  ('2nd year', 'Digestive System'),
  ('2nd year', 'Urinary System'),
  ('2nd year', 'Endocrine & Reproductive Systems'),
  ('2nd year', 'Nervous System & Sense Organs'),
  ('2nd year', 'Fundamental Immunology'),
  ('2nd year', 'Genetics'),

  -- 3rd year
  ('3rd year', 'Medical & Surgical Semiology'),
  ('3rd year', 'Pathophysiology'),
  ('3rd year', 'Anatomopathology'),
  ('3rd year', 'Microbiology'),
  ('3rd year', 'Immunology'),
  ('3rd year', 'Parasitology'),
  ('3rd year', 'Pharmacology'),
  ('3rd year', 'Medical Biochemistry'),
  ('3rd year', 'Medical Imaging (Radiology)')
ON CONFLICT (name) DO UPDATE
SET year_level = EXCLUDED.year_level;

-- =============================================================================
-- 7) HELPERS FOR RLS POLICIES
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_admin(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = uid
      AND p.role = 'admin'
      AND p.is_validated = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_validated_teacher(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = uid
      AND p.role = 'teacher'
      AND p.is_validated = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_academic_year(uid UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT p.academic_year
  FROM public.profiles p
  WHERE p.id = uid
    AND p.role = 'student'
    AND p.is_validated = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.student_can_access_module(uid UUID, mod_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.modules m
      ON m.id = mod_id
    WHERE p.id = uid
      AND p.role = 'student'
      AND p.is_validated = TRUE
      AND p.academic_year = m.year_level
  );
$$;

-- =============================================================================
-- 8) ENABLE RLS
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anagrams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brief_exams ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 9) DROP OLD/CONFLICTING POLICIES (idempotent)
-- =============================================================================

DROP POLICY IF EXISTS profiles_select_all ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;

DROP POLICY IF EXISTS flashcards_select_all ON public.flashcards;
DROP POLICY IF EXISTS flashcards_insert_auth ON public.flashcards;

-- =============================================================================
-- 10) RLS POLICIES - PROFILES
-- =============================================================================

-- Users can read their own profile
CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Users can insert their own profile row
CREATE POLICY profiles_insert_own
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Users can update limited own profile data (excluding admin-only validation changes by app convention)
CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Admins can read all profiles
CREATE POLICY profiles_admin_select_all
ON public.profiles
FOR SELECT
USING (public.is_admin(auth.uid()));

-- Admins can update all profiles (including is_validated)
CREATE POLICY profiles_admin_update_all
ON public.profiles
FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- =============================================================================
-- 11) RLS POLICIES - MODULES
-- =============================================================================

-- Validated authenticated users (students/teachers/admins) can read modules
CREATE POLICY modules_select_validated_users
ON public.modules
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_validated = TRUE
  )
);

-- Only admins can mutate modules
CREATE POLICY modules_admin_insert
ON public.modules
FOR INSERT
WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY modules_admin_update
ON public.modules
FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY modules_admin_delete
ON public.modules
FOR DELETE
USING (public.is_admin(auth.uid()));

-- =============================================================================
-- 12) RLS POLICIES - FLASHCARDS / ANAGRAMS / BRIEF EXAMS
-- =============================================================================

-- ---------- FLASHCARDS ----------
-- Teachers (validated) can insert/update/delete
CREATE POLICY flashcards_teacher_insert
ON public.flashcards
FOR INSERT
WITH CHECK (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY flashcards_teacher_update
ON public.flashcards
FOR UPDATE
USING (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY flashcards_teacher_delete
ON public.flashcards
FOR DELETE
USING (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

-- Students (validated) can select only records for their academic year modules
CREATE POLICY flashcards_student_select_by_year
ON public.flashcards
FOR SELECT
USING (public.student_can_access_module(auth.uid(), module_id));

-- Admin can select all for moderation
CREATE POLICY flashcards_admin_select_all
ON public.flashcards
FOR SELECT
USING (public.is_admin(auth.uid()));

-- ---------- ANAGRAMS ----------
CREATE POLICY anagrams_teacher_insert
ON public.anagrams
FOR INSERT
WITH CHECK (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY anagrams_teacher_update
ON public.anagrams
FOR UPDATE
USING (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY anagrams_teacher_delete
ON public.anagrams
FOR DELETE
USING (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY anagrams_student_select_by_year
ON public.anagrams
FOR SELECT
USING (public.student_can_access_module(auth.uid(), module_id));

CREATE POLICY anagrams_admin_select_all
ON public.anagrams
FOR SELECT
USING (public.is_admin(auth.uid()));

-- ---------- BRIEF EXAMS ----------
CREATE POLICY brief_exams_teacher_insert
ON public.brief_exams
FOR INSERT
WITH CHECK (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY brief_exams_teacher_update
ON public.brief_exams
FOR UPDATE
USING (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY brief_exams_teacher_delete
ON public.brief_exams
FOR DELETE
USING (public.is_validated_teacher(auth.uid()) AND created_by = auth.uid());

CREATE POLICY brief_exams_student_select_by_year
ON public.brief_exams
FOR SELECT
USING (public.student_can_access_module(auth.uid(), module_id));

CREATE POLICY brief_exams_admin_select_all
ON public.brief_exams
FOR SELECT
USING (public.is_admin(auth.uid()));

COMMIT;
