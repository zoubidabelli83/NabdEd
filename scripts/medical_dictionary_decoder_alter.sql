-- Non-destructive ALTER for Decoder compatibility
-- Run in Supabase SQL Editor

BEGIN;

-- 1) Add missing columns required by System Decoder
ALTER TABLE public.medical_dictionary
  ADD COLUMN IF NOT EXISTS system_name TEXT,
  ADD COLUMN IF NOT EXISTS organ_name TEXT,
  ADD COLUMN IF NOT EXISTS prefix_meaning TEXT,
  ADD COLUMN IF NOT EXISTS root_meaning TEXT,
  ADD COLUMN IF NOT EXISTS suffix_meaning TEXT;

-- 2) Backfill safe defaults for existing rows
UPDATE public.medical_dictionary
SET
  system_name = COALESCE(NULLIF(system_name, ''), category, 'General'),
  organ_name = COALESCE(NULLIF(organ_name, ''), word, 'General'),
  prefix_meaning = COALESCE(prefix_meaning, ''),
  root_meaning = COALESCE(root_meaning, ''),
  suffix_meaning = COALESCE(suffix_meaning, '')
WHERE
  system_name IS NULL
  OR organ_name IS NULL
  OR prefix_meaning IS NULL
  OR root_meaning IS NULL
  OR suffix_meaning IS NULL;

-- 3) Optional quality constraints (lightweight)
ALTER TABLE public.medical_dictionary
  ALTER COLUMN system_name SET DEFAULT 'General',
  ALTER COLUMN organ_name SET DEFAULT 'General',
  ALTER COLUMN prefix_meaning SET DEFAULT '',
  ALTER COLUMN root_meaning SET DEFAULT '',
  ALTER COLUMN suffix_meaning SET DEFAULT '';

-- 4) Indexes to speed decoder filters
CREATE INDEX IF NOT EXISTS idx_dictionary_system_name
  ON public.medical_dictionary(system_name);

CREATE INDEX IF NOT EXISTS idx_dictionary_organ_name
  ON public.medical_dictionary(organ_name);

-- 5) Optional seed rows for immediate decoder demo (idempotent by word+system)
INSERT INTO public.medical_dictionary
  (word, phonetic, prefix, root, suffix, def_en, def_fr, category, system_name, organ_name, prefix_meaning, root_meaning, suffix_meaning)
SELECT *
FROM (
  VALUES
    ('Cardiology', 'kar-dee-OL-uh-jee', 'cardio', 'log', 'y', 'Medical study of the heart', 'Cardiologie', 'Cardiovascular', 'Cardiovascular', 'Heart', 'heart', 'study/discourse', 'field of study'),
    ('Neurology', 'noor-OL-uh-jee', 'neuro', 'log', 'y', 'Medical study of the nervous system', 'Neurologie', 'Nervous', 'Nervous', 'Brain', 'nerve', 'study/discourse', 'field of study'),
    ('Gastroenteritis', 'gas-troh-en-tuh-RY-tis', 'gastro', 'enter', 'itis', 'Inflammation of stomach and intestines', 'Gastro-entérite', 'Digestive', 'Digestive', 'Stomach', 'stomach', 'intestine', 'inflammation'),
    ('Bronchiolitis', 'brong-kee-oh-LY-tis', 'bronchio', 'ol', 'itis', 'Inflammation of the bronchioles', 'Bronchiolite', 'Respiratory', 'Respiratory', 'Bronchiole', 'bronchiole', 'small', 'inflammation')
) AS v(word, phonetic, prefix, root, suffix, def_en, def_fr, category, system_name, organ_name, prefix_meaning, root_meaning, suffix_meaning)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.medical_dictionary d
  WHERE d.word = v.word
    AND COALESCE(d.system_name, '') = COALESCE(v.system_name, '')
);

COMMIT;
