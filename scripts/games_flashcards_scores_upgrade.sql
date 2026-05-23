-- Games + Flashcards + Scores upgrade
-- Non-destructive and idempotent
-- Run in Supabase SQL Editor

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) Ensure required extension
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 2) Flashcards expansion
--    - Inserts curated flashcards from medical_dictionary
--    - Avoids duplicates by (term_id, front_text, back_text)
-- ---------------------------------------------------------------------------

-- Curated flashcards (linked by word)
WITH curated(word, front_text, back_text) AS (
  VALUES
    ('Cardiology', 'Define cardiology', 'The medical study of the heart (FR: Cardiologie).'),
    ('Neurology', 'Define neurology', 'The medical study of the nervous system (FR: Neurologie).'),
    ('Gastritis', 'What does gastritis mean?', 'Inflammation of the stomach lining (FR: Gastrite).'),
    ('Bronchitis', 'What does bronchitis mean?', 'Inflammation of the bronchial tubes (FR: Bronchite).'),
    ('Dermatitis', 'What does dermatitis mean?', 'Inflammation of the skin (FR: Dermatite).'),
    ('Nephrology', 'Define nephrology', 'Medical specialty focused on kidneys (FR: Néphrologie).'),
    ('Hysterectomy', 'What is hysterectomy?', 'Surgical removal of the uterus (FR: Hystérectomie).'),
    ('Arthroscopy', 'What is arthroscopy?', 'Endoscopic examination of a joint (FR: Arthroscopie).'),
    ('Hepatology', 'Define hepatology', 'Study of the liver and related disorders (FR: Hépatologie).'),
    ('Immunology', 'Define immunology', 'Study of the immune system (FR: Immunologie).')
)
INSERT INTO public.flashcards (id, term_id, front_text, back_text, is_ai_generated, created_at)
SELECT
  gen_random_uuid(),
  d.id,
  c.front_text,
  c.back_text,
  FALSE,
  NOW()
FROM curated c
JOIN public.medical_dictionary d
  ON lower(d.word) = lower(c.word)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.flashcards f
  WHERE f.term_id = d.id
    AND f.front_text = c.front_text
    AND f.back_text = c.back_text
);

-- Bulk morphology flashcards from dictionary rows (up to 120 entries)
DO $$
DECLARE
  has_prefix BOOLEAN;
  has_root BOOLEAN;
  has_suffix BOOLEAN;
  has_def_fr BOOLEAN;
  sql_text TEXT;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'medical_dictionary' AND column_name = 'prefix'
  ) INTO has_prefix;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'medical_dictionary' AND column_name = 'root'
  ) INTO has_root;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'medical_dictionary' AND column_name = 'suffix'
  ) INTO has_suffix;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'medical_dictionary' AND column_name = 'def_fr'
  ) INTO has_def_fr;

  sql_text := format($q$
    INSERT INTO public.flashcards (id, term_id, front_text, back_text, is_ai_generated, created_at)
    SELECT
      gen_random_uuid(),
      d.id,
      CONCAT('Break down "', d.word, '" into prefix/root/suffix'),
      CONCAT(
        'Prefix: ', COALESCE(NULLIF(%s, ''), '—'),
        ' | Root: ', COALESCE(NULLIF(%s, ''), '—'),
        ' | Suffix: ', COALESCE(NULLIF(%s, ''), '—'),
        E'\nFR Context: ', COALESCE(NULLIF(%s, ''), 'N/A')
      ),
      FALSE,
      NOW()
    FROM public.medical_dictionary d
    WHERE d.word IS NOT NULL
      AND d.word <> ''
      AND NOT EXISTS (
        SELECT 1
        FROM public.flashcards f
        WHERE f.term_id = d.id
          AND f.front_text = CONCAT('Break down "', d.word, '" into prefix/root/suffix')
      )
    ORDER BY d.created_at DESC
    LIMIT 120;
  $q$,
    CASE WHEN has_prefix THEN 'd.prefix' ELSE '''''' END,
    CASE WHEN has_root THEN 'd.root' ELSE '''''' END,
    CASE WHEN has_suffix THEN 'd.suffix' ELSE '''''' END,
    CASE WHEN has_def_fr THEN 'd.def_fr' ELSE '''''' END
  );

  EXECUTE sql_text;
END $$;

-- ---------------------------------------------------------------------------
-- 3) Anagram content table + seed
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.anagram_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term TEXT NOT NULL,
  hint_en TEXT,
  hint_fr TEXT,
  system_name TEXT,
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.anagram_terms ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'anagram_terms' AND policyname = 'anagram_terms_select_auth'
  ) THEN
    CREATE POLICY "anagram_terms_select_auth"
      ON public.anagram_terms
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_anagram_terms_term_lower ON public.anagram_terms ((lower(term)));
CREATE INDEX IF NOT EXISTS idx_anagram_terms_system ON public.anagram_terms (system_name);
CREATE INDEX IF NOT EXISTS idx_anagram_terms_active ON public.anagram_terms (active);

-- Seed anagram terms (idempotent by lower(term))
WITH anagrams(term, hint_en, hint_fr, system_name, difficulty) AS (
  VALUES
    ('CARDIOLOGY', 'Study of the heart', 'Étude du cœur', 'Cardiovascular', 'easy'),
    ('NEUROLOGY', 'Study of the nervous system', 'Étude du système nerveux', 'Nervous', 'easy'),
    ('GASTRITIS', 'Inflammation of stomach lining', 'Inflammation de la muqueuse gastrique', 'Digestive', 'easy'),
    ('BRONCHITIS', 'Inflammation of bronchi', 'Inflammation des bronches', 'Respiratory', 'easy'),
    ('HEPATOLOGY', 'Study of the liver', 'Étude du foie', 'Digestive', 'medium'),
    ('DERMATITIS', 'Inflammation of skin', 'Inflammation de la peau', 'Integumentary', 'easy'),
    ('NEPHROLOGY', 'Kidney specialty', 'Spécialité du rein', 'Urinary', 'medium'),
    ('IMMUNOLOGY', 'Study of immunity', 'Étude de l''immunité', 'Lymphatic', 'medium'),
    ('HYSTERECTOMY', 'Surgical removal of uterus', 'Ablation chirurgicale de l''utérus', 'Reproductive', 'hard'),
    ('ARTHROSCOPY', 'Joint endoscopic exam', 'Examen endoscopique d''une articulation', 'Musculoskeletal', 'medium'),
    ('COLONOSCOPY', 'Colon endoscopic exam', 'Examen endoscopique du côlon', 'Digestive', 'medium'),
    ('ENCEPHALITIS', 'Inflammation of the brain', 'Inflammation du cerveau', 'Nervous', 'hard'),
    ('PANCREATITIS', 'Inflammation of pancreas', 'Inflammation du pancréas', 'Endocrine', 'medium'),
    ('PHLEBOTOMY', 'Incision/puncture of a vein', 'Ponction/incision d''une veine', 'Cardiovascular', 'medium'),
    ('LYMPHADENITIS', 'Lymph node inflammation', 'Inflammation des ganglions lymphatiques', 'Lymphatic', 'hard')
)
INSERT INTO public.anagram_terms (term, hint_en, hint_fr, system_name, difficulty, active)
SELECT a.term, a.hint_en, a.hint_fr, a.system_name, a.difficulty, TRUE
FROM anagrams a
WHERE NOT EXISTS (
  SELECT 1
  FROM public.anagram_terms t
  WHERE lower(t.term) = lower(a.term)
);

-- ---------------------------------------------------------------------------
-- 4) Activate per-user scoring in game_scores
--    - Keep max score per (student_id, game_type)
-- ---------------------------------------------------------------------------

-- Ensure uniqueness for upsert-style operations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'game_scores'
      AND indexname = 'uq_game_scores_student_game_type'
  ) THEN
    CREATE UNIQUE INDEX uq_game_scores_student_game_type
      ON public.game_scores(student_id, game_type);
  END IF;
END $$;

-- Function to submit score safely for authenticated user
CREATE OR REPLACE FUNCTION public.submit_game_score(
  p_game_type TEXT,
  p_score INTEGER
)
RETURNS public.game_scores
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid UUID;
  v_row public.game_scores;
BEGIN
  v_uid := auth.uid();

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_game_type NOT IN ('Anagram', 'Quiz') THEN
    RAISE EXCEPTION 'Invalid game type: %', p_game_type;
  END IF;

  IF p_score IS NULL OR p_score < 0 THEN
    RAISE EXCEPTION 'Invalid score value';
  END IF;

  INSERT INTO public.game_scores (id, student_id, game_type, score, created_at)
  VALUES (gen_random_uuid(), v_uid, p_game_type, p_score, NOW())
  ON CONFLICT (student_id, game_type)
  DO UPDATE
  SET score = GREATEST(public.game_scores.score, EXCLUDED.score),
      created_at = NOW()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- Restrict execution to authenticated users only
REVOKE ALL ON FUNCTION public.submit_game_score(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_game_score(TEXT, INTEGER) TO authenticated;

COMMIT;

-- ---------------------------------------------------------------------------
-- Verification queries (run manually after script)
-- ---------------------------------------------------------------------------
-- select count(*) as flashcards_count from public.flashcards;
-- select count(*) as anagram_terms_count from public.anagram_terms where active = true;
-- select * from public.game_scores order by created_at desc limit 20;
