-- Populate medical_dictionary with decoder-ready examples
-- Non-destructive, idempotent, and robust to body_systems column differences
-- Run in Supabase SQL Editor

BEGIN;

-- 1) Ensure decoder columns exist
ALTER TABLE public.medical_dictionary
  ADD COLUMN IF NOT EXISTS system_name TEXT,
  ADD COLUMN IF NOT EXISTS organ_name TEXT,
  ADD COLUMN IF NOT EXISTS prefix_meaning TEXT,
  ADD COLUMN IF NOT EXISTS root_meaning TEXT,
  ADD COLUMN IF NOT EXISTS suffix_meaning TEXT;

-- 2) Normalize defaults on existing rows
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

-- 3) Use body_systems.name_en (confirmed in your schema)
DO $$
BEGIN

  -- 4) Temp seed source
  CREATE TEMP TABLE _decoder_seed (
    system_name TEXT,
    organ_name TEXT,
    word TEXT,
    phonetic TEXT,
    prefix TEXT,
    root TEXT,
    suffix TEXT,
    prefix_meaning TEXT,
    root_meaning TEXT,
    suffix_meaning TEXT,
    def_en TEXT,
    def_fr TEXT,
    category TEXT
  ) ON COMMIT DROP;

  INSERT INTO _decoder_seed (
    system_name, organ_name, word, phonetic, prefix, root, suffix,
    prefix_meaning, root_meaning, suffix_meaning, def_en, def_fr, category
  )
  VALUES
  -- Cardiovascular
  ('Cardiovascular','Heart','Cardiology','kar-dee-OL-uh-jee','cardio','log','y','heart','study/discourse','field of study','Medical study of the heart','Cardiologie','Cardiovascular'),
  ('Cardiovascular','Artery','Arteritis','ar-ter-EYE-tis','arter','it','is','','inflammation marker','condition','Inflammation of an artery','Artérite','Cardiovascular'),
  ('Cardiovascular','Blood vessel','Angioplasty','AN-jee-oh-plas-tee','angio','plast','y','vessel','surgical repair','procedure noun','Surgical repair of a blood vessel','Angioplastie','Cardiovascular'),
  ('Cardiovascular','Vein','Phlebotomy','fleh-BOT-uh-mee','phlebo','tom','y','vein','cut/incision','procedure noun','Incision into a vein','Phlébotomie','Cardiovascular'),

  -- Respiratory
  ('Respiratory','Lung','Pulmonology','pul-muh-NOL-uh-jee','pulmono','log','y','lung','study/discourse','field of study','Medical study of lungs','Pneumologie','Respiratory'),
  ('Respiratory','Bronchus','Bronchitis','brong-KYE-tis','bronch','it','is','bronchus','inflammation marker','condition','Inflammation of the bronchial tubes','Bronchite','Respiratory'),
  ('Respiratory','Larynx','Laryngoscopy','lar-in-GOS-kuh-pee','laryngo','scop','y','larynx','to view/examine','procedure noun','Endoscopic examination of the larynx','Laryngoscopie','Respiratory'),
  ('Respiratory','Pleura','Pleurisy','PLOOR-ih-see','pleur','','isy','pleura','','condition','Inflammation of pleura','Pleurésie','Respiratory'),

  -- Nervous
  ('Nervous','Nerve','Neurology','noor-OL-uh-jee','neuro','log','y','nerve','study/discourse','field of study','Medical study of the nervous system','Neurologie','Nervous'),
  ('Nervous','Brain','Encephalitis','en-sef-uh-LYE-tis','encephal','it','is','brain','inflammation marker','condition','Inflammation of the brain','Encéphalite','Nervous'),
  ('Nervous','Meninges','Meningitis','men-in-JYE-tis','mening','it','is','meninges','inflammation marker','condition','Inflammation of the meninges','Méningite','Nervous'),
  ('Nervous','Spinal cord','Myelopathy','my-eh-LOP-uh-thee','myelo','path','y','spinal cord','disease','condition','Disease of the spinal cord','Myélopathie','Nervous'),

  -- Digestive
  ('Digestive','Stomach','Gastritis','gas-TRY-tis','gastr','it','is','stomach','inflammation marker','condition','Inflammation of the stomach','Gastrite','Digestive'),
  ('Digestive','Intestine','Enteropathy','en-ter-OP-uh-thee','entero','path','y','intestine','disease','condition','Disease of the intestine','Entéropathie','Digestive'),
  ('Digestive','Liver','Hepatology','hep-uh-TOL-uh-jee','hepato','log','y','liver','study/discourse','field of study','Medical study of the liver','Hépatologie','Digestive'),
  ('Digestive','Colon','Colonoscopy','koh-luh-NOS-kuh-pee','colono','scop','y','colon','to view/examine','procedure noun','Endoscopic examination of the colon','Coloscopie','Digestive'),

  -- Musculoskeletal
  ('Musculoskeletal','Bone','Osteology','os-tee-OL-uh-jee','osteo','log','y','bone','study/discourse','field of study','Study of bones','Ostéologie','Musculoskeletal'),
  ('Musculoskeletal','Muscle','Myopathy','my-OP-uh-thee','myo','path','y','muscle','disease','condition','Muscle disease','Myopathie','Musculoskeletal'),
  ('Musculoskeletal','Joint','Arthroscopy','ar-THROS-kuh-pee','arthro','scop','y','joint','to view/examine','procedure noun','Endoscopic examination of a joint','Arthroscopie','Musculoskeletal'),
  ('Musculoskeletal','Cartilage','Chondritis','kon-DRY-tis','chondr','it','is','cartilage','inflammation marker','condition','Inflammation of cartilage','Chondrite','Musculoskeletal'),

  -- Urinary
  ('Urinary','Kidney','Nephrology','neh-FROL-uh-jee','nephro','log','y','kidney','study/discourse','field of study','Medical study of kidneys','Néphrologie','Urinary'),
  ('Urinary','Kidney','Nephritis','neh-FRY-tis','nephr','it','is','kidney','inflammation marker','condition','Inflammation of kidney','Néphrite','Urinary'),
  ('Urinary','Bladder','Cystoscopy','sis-TOS-kuh-pee','cysto','scop','y','bladder','to view/examine','procedure noun','Endoscopic examination of bladder','Cystoscopie','Urinary'),
  ('Urinary','Urine','Hematuria','hee-muh-TOOR-ee-uh','hema','ur','ia','blood','urine','condition','Blood in urine','Hématurie','Urinary'),

  -- Endocrine
  ('Endocrine','Thyroid','Thyroiditis','thy-roy-DYE-tis','thyroid','it','is','thyroid gland','inflammation marker','condition','Inflammation of thyroid','Thyroïdite','Endocrine'),
  ('Endocrine','Pancreas','Pancreatitis','pan-kree-uh-TYE-tis','pancreat','it','is','pancreas','inflammation marker','condition','Inflammation of pancreas','Pancréatite','Endocrine'),
  ('Endocrine','Hormone','Endocrinology','en-doh-kri-NOL-uh-jee','endo','crin','ology','within','secrete','study','Study of endocrine glands/hormones','Endocrinologie','Endocrine'),
  ('Endocrine','Adrenal','Adrenalectomy','uh-DREE-nuh-LEK-tuh-mee','adrenal','ectom','y','adrenal gland','surgical removal','procedure noun','Surgical removal of adrenal gland','Surrénalectomie','Endocrine'),

  -- Reproductive
  ('Reproductive','Uterus','Hysterectomy','his-ter-EK-tuh-mee','hyster','ectom','y','uterus','surgical removal','procedure noun','Surgical removal of uterus','Hystérectomie','Reproductive'),
  ('Reproductive','Ovary','Oophoritis','oo-uh-for-EYE-tis','oophor','it','is','ovary','inflammation marker','condition','Inflammation of ovary','Oophorite','Reproductive'),
  ('Reproductive','Testis','Orchitis','or-KYE-tis','orch','it','is','testis','inflammation marker','condition','Inflammation of testis','Orchite','Reproductive'),
  ('Reproductive','Prostate','Prostatology','pros-tuh-TOL-uh-jee','prostat','log','y','prostate','study/discourse','field of study','Study of prostate','Prostatologie','Reproductive'),

  -- Integumentary
  ('Integumentary','Skin','Dermatology','der-muh-TOL-uh-jee','dermato','log','y','skin','study/discourse','field of study','Medical study of skin','Dermatologie','Integumentary'),
  ('Integumentary','Skin','Dermatitis','der-muh-TYE-tis','dermat','it','is','skin','inflammation marker','condition','Inflammation of skin','Dermatite','Integumentary'),
  ('Integumentary','Nail','Onychomycosis','on-ih-koh-my-KOH-sis','onycho','myc','osis','nail','fungus','condition','Fungal infection of nails','Onychomycose','Integumentary'),
  ('Integumentary','Hair','Trichology','tri-KOL-uh-jee','tricho','log','y','hair','study/discourse','field of study','Study of hair/scalp disorders','Trichologie','Integumentary'),

  -- Lymphatic
  ('Lymphatic','Lymph node','Lymphadenitis','lim-fad-eh-NYE-tis','lymphaden','it','is','lymph node','inflammation marker','condition','Inflammation of lymph nodes','Lymphadénite','Lymphatic'),
  ('Lymphatic','Lymph vessel','Lymphangioma','lim-fan-jee-OH-muh','lymphangio','oma','','lymph vessel','tumor/mass','', 'Benign tumor of lymph vessels','Lymphangiome','Lymphatic'),
  ('Lymphatic','Spleen','Splenomegaly','splee-no-MEG-uh-lee','spleno','megaly','','spleen','enlargement','','Enlargement of spleen','Splénomégalie','Lymphatic'),
  ('Lymphatic','Immunity','Immunology','im-myoo-NOL-uh-jee','immuno','log','y','immune','study/discourse','field of study','Study of immune system','Immunologie','Lymphatic');

  -- 5) Insert only seed rows that match existing body_systems values via name_en
  INSERT INTO public.medical_dictionary (
    word, phonetic, prefix, root, suffix,
    def_en, def_fr, category,
    system_name, organ_name,
    prefix_meaning, root_meaning, suffix_meaning
  )
  SELECT
    s.word, s.phonetic, s.prefix, s.root, s.suffix,
    s.def_en, s.def_fr, s.category,
    s.system_name, s.organ_name,
    s.prefix_meaning, s.root_meaning, s.suffix_meaning
  FROM _decoder_seed s
  WHERE EXISTS (
    SELECT 1
    FROM public.body_systems b
    WHERE lower(COALESCE(b.name_en, '')) = lower(COALESCE(s.system_name, ''))
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.medical_dictionary d
    WHERE lower(d.word) = lower(s.word)
      AND lower(COALESCE(d.system_name, '')) = lower(COALESCE(s.system_name, ''))
  );

END $$;

-- 6) Helpful indexes
CREATE INDEX IF NOT EXISTS idx_dictionary_system_name ON public.medical_dictionary(system_name);
CREATE INDEX IF NOT EXISTS idx_dictionary_organ_name ON public.medical_dictionary(organ_name);
CREATE INDEX IF NOT EXISTS idx_dictionary_word_lower ON public.medical_dictionary((lower(word)));

COMMIT;
