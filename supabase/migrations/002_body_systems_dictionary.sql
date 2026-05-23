-- 002_body_systems_dictionary.sql
-- Medical Dictionary upgrade: strict body-system classification (12 systems)

-- Required extension for UUID generation (safe no-op if already installed)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) BODY SYSTEMS MASTER TABLE
CREATE TABLE IF NOT EXISTS public.body_systems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL UNIQUE,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  icon_name TEXT NOT NULL,
  color_hex TEXT NOT NULL CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order SMALLINT NOT NULL UNIQUE CHECK (sort_order BETWEEN 1 AND 12)
);

-- 2) MEDICAL DICTIONARY TABLE (aligned to required schema)
-- If table exists from prior migration, ensure required columns are present.
CREATE TABLE IF NOT EXISTS public.medical_dictionary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word TEXT NOT NULL,
  phonetic TEXT,
  prefix TEXT DEFAULT '',
  root TEXT DEFAULT '',
  suffix TEXT DEFAULT '',
  def_en TEXT NOT NULL,
  def_fr TEXT NOT NULL,
  def_ar TEXT NOT NULL DEFAULT '',
  body_system_id UUID REFERENCES public.body_systems(id) ON DELETE RESTRICT,
  difficulty TEXT NOT NULL DEFAULT 'intermediate' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  audio_url TEXT,
  example_en TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backward-compatible alterations if table already existed with old structure
ALTER TABLE public.medical_dictionary
  ADD COLUMN IF NOT EXISTS def_ar TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS body_system_id UUID REFERENCES public.body_systems(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'intermediate',
  ADD COLUMN IF NOT EXISTS example_en TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'medical_dictionary_difficulty_check'
  ) THEN
    ALTER TABLE public.medical_dictionary
      ADD CONSTRAINT medical_dictionary_difficulty_check
      CHECK (difficulty IN ('beginner', 'intermediate', 'advanced'));
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 3) Seed EXACTLY 12 body systems (medically accurate naming + stable order/colors)
INSERT INTO public.body_systems (name_en, name_fr, name_ar, icon_name, color_hex, sort_order)
VALUES
  ('Nervous', 'Système nerveux', 'الجهاز العصبي', 'brain', '#6366F1', 1),
  ('Digestive', 'Système digestif', 'الجهاز الهضمي', 'utensils', '#F59E0B', 2),
  ('Cardiovascular', 'Système cardiovasculaire', 'الجهاز القلبي الوعائي', 'heart-pulse', '#EF4444', 3),
  ('Respiratory', 'Système respiratoire', 'الجهاز التنفسي', 'lungs', '#06B6D4', 4),
  ('Musculoskeletal', 'Système musculosquelettique', 'الجهاز العضلي الهيكلي', 'bone', '#84CC16', 5),
  ('Endocrine', 'Système endocrinien', 'جهاز الغدد الصماء', 'activity', '#A855F7', 6),
  ('Urinary', 'Système urinaire', 'الجهاز البولي', 'droplets', '#0EA5E9', 7),
  ('Reproductive', 'Système reproducteur', 'الجهاز التناسلي', 'baby', '#EC4899', 8),
  ('Immune', 'Système immunitaire', 'الجهاز المناعي', 'shield-check', '#10B981', 9),
  ('Integumentary', 'Système tégumentaire', 'الجهاز اللحافي', 'scan-face', '#F97316', 10),
  ('Lymphatic', 'Système lymphatique', 'الجهاز اللمفاوي', 'git-branch-plus', '#14B8A6', 11),
  ('Sensory', 'Système sensoriel', 'الجهاز الحسي', 'eye', '#8B5CF6', 12)
ON CONFLICT (name_en) DO UPDATE
SET
  name_fr = EXCLUDED.name_fr,
  name_ar = EXCLUDED.name_ar,
  icon_name = EXCLUDED.icon_name,
  color_hex = EXCLUDED.color_hex,
  sort_order = EXCLUDED.sort_order;

-- 4) RLS
ALTER TABLE public.body_systems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_dictionary ENABLE ROW LEVEL SECURITY;

-- Public read access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'body_systems'
      AND policyname = 'body_systems_public_select'
  ) THEN
    CREATE POLICY body_systems_public_select
      ON public.body_systems
      FOR SELECT
      USING (true);
  END IF;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'medical_dictionary'
      AND policyname = 'medical_dictionary_public_select'
  ) THEN
    CREATE POLICY medical_dictionary_public_select
      ON public.medical_dictionary
      FOR SELECT
      USING (true);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Teachers/Admins write access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'medical_dictionary'
      AND policyname = 'medical_dictionary_insert_teacher_admin'
  ) THEN
    CREATE POLICY medical_dictionary_insert_teacher_admin
      ON public.medical_dictionary
      FOR INSERT
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid()
            AND p.role IN ('teacher', 'admin')
        )
      );
  END IF;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'medical_dictionary'
      AND policyname = 'medical_dictionary_update_teacher_admin'
  ) THEN
    CREATE POLICY medical_dictionary_update_teacher_admin
      ON public.medical_dictionary
      FOR UPDATE
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid()
            AND p.role IN ('teacher', 'admin')
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid()
            AND p.role IN ('teacher', 'admin')
        )
      );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 5) Indexes
CREATE INDEX IF NOT EXISTS idx_medical_dictionary_body_system_id
  ON public.medical_dictionary(body_system_id);

CREATE INDEX IF NOT EXISTS idx_medical_dictionary_word
  ON public.medical_dictionary(word);

CREATE INDEX IF NOT EXISTS idx_medical_dictionary_root
  ON public.medical_dictionary(root);

-- 6) Ensure handle_new_user() exists (if not already present)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc
    WHERE proname = 'handle_new_user'
      AND pg_function_is_visible(oid)
  ) THEN
    EXECUTE $fn$
      CREATE FUNCTION public.handle_new_user()
      RETURNS TRIGGER
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $inner$
      BEGIN
        INSERT INTO public.profiles (id, full_name, role)
        VALUES (
          NEW.id,
          COALESCE(NEW.raw_user_meta_data->>'full_name', 'New Student'),
          'student'
        );
        RETURN NEW;
      END;
      $inner$;
    $fn$;
  END IF;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE PROCEDURE public.handle_new_user();
  END IF;
END;
$$ LANGUAGE plpgsql;
