export interface MedicalTerm {
  id: string
  word: string
  phonetic: string
  prefix: string
  root: string
  suffix: string
  def_en: string
  def_fr: string
  audio_url?: string
  category: string
}

export interface Flashcard {
  id: string
  term_id: string
  front_text: string
  back_text: string
  is_ai_generated: boolean
}

export interface LibraryItem {
  id: string
  category: "Listening" | "Reading"
  media_type: "YouTube" | "PDF" | "Podcast"
  title: string
  url: string
  description: string
  summary_en?: string
  summary_fr?: string
  summary_ar?: string
  thumbnail?: string
  duration?: string
}

export interface GameScore {
  id: string
  game_type: "Anagram" | "Quiz"
  score: number
  date: string
}

export interface UserProfile {
  id: string
  full_name: string
  role: "student" | "teacher"
  xp_points: number
  current_streak: number
  b2_progress: number
}

// ── Mock Medical Dictionary ──────────────────────────────────────────────────
export const MEDICAL_TERMS: MedicalTerm[] = [
  {
    id: "1",
    word: "Cardiology",
    phonetic: "/ˌkɑːrdiˈɒlədʒi/",
    prefix: "Cardio-",
    root: "logy",
    suffix: "",
    def_en: "The branch of medicine that deals with diseases and abnormalities of the heart.",
    def_fr: "La branche de la médecine qui traite des maladies et anomalies du cœur.",
    category: "Specialty",
  },
  {
    id: "2",
    word: "Nephrology",
    phonetic: "/nɪˈfrɒlədʒi/",
    prefix: "Nephro-",
    root: "logy",
    suffix: "",
    def_en: "The medical specialty concerned with the kidneys — their structure, function, and diseases.",
    def_fr: "La spécialité médicale concernant les reins — leur structure, fonction et maladies.",
    category: "Specialty",
  },
  {
    id: "3",
    word: "Hepatitis",
    phonetic: "/ˌhɛpəˈtaɪtɪs/",
    prefix: "Hepat-",
    root: "itis",
    suffix: "",
    def_en: "Inflammation of the liver, commonly caused by viral infection.",
    def_fr: "Inflammation du foie, causée généralement par une infection virale.",
    category: "Disease",
  },
  {
    id: "4",
    word: "Bradycardia",
    phonetic: "/ˌbreɪdiˈkɑːrdiə/",
    prefix: "Brady-",
    root: "card",
    suffix: "-ia",
    def_en: "An abnormally slow heart rate, typically fewer than 60 beats per minute.",
    def_fr: "Fréquence cardiaque anormalement lente, généralement inférieure à 60 bpm.",
    category: "Symptom",
  },
  {
    id: "5",
    word: "Pneumonia",
    phonetic: "/njuːˈməʊniə/",
    prefix: "Pneumo-",
    root: "nia",
    suffix: "",
    def_en: "Infection that inflames the air sacs in one or both lungs.",
    def_fr: "Infection qui enflamme les alvéoles pulmonaires dans un ou deux poumons.",
    category: "Disease",
  },
  {
    id: "6",
    word: "Gastroenterology",
    phonetic: "/ˌɡæstrəʊˌɛntəˈrɒlədʒi/",
    prefix: "Gastro-",
    root: "entero-logy",
    suffix: "",
    def_en: "The branch of medicine focused on the digestive system and its disorders.",
    def_fr: "La branche de la médecine axée sur le système digestif et ses troubles.",
    category: "Specialty",
  },
  {
    id: "7",
    word: "Tachycardia",
    phonetic: "/ˌtækɪˈkɑːrdiə/",
    prefix: "Tachy-",
    root: "card",
    suffix: "-ia",
    def_en: "Abnormally rapid heart rate, exceeding 100 beats per minute at rest.",
    def_fr: "Fréquence cardiaque anormalement rapide, dépassant 100 bpm au repos.",
    category: "Symptom",
  },
  {
    id: "8",
    word: "Osteoporosis",
    phonetic: "/ˌɒstiəʊpəˈrəʊsɪs/",
    prefix: "Osteo-",
    root: "poros",
    suffix: "-osis",
    def_en: "A condition in which bones become weak and brittle, increasing fracture risk.",
    def_fr: "Condition où les os deviennent faibles et fragiles, augmentant le risque de fractures.",
    category: "Disease",
  },
  {
    id: "9",
    word: "Neurology",
    phonetic: "/njʊˈrɒlədʒi/",
    prefix: "Neuro-",
    root: "logy",
    suffix: "",
    def_en: "The branch of medicine dealing with disorders of the nervous system.",
    def_fr: "La branche de la médecine traitant des troubles du système nerveux.",
    category: "Specialty",
  },
  {
    id: "10",
    word: "Dermatitis",
    phonetic: "/ˌdɜːrməˈtaɪtɪs/",
    prefix: "Dermato-",
    root: "derm",
    suffix: "-itis",
    def_en: "Inflammation of the skin resulting in itchy, red, swollen, and cracked skin.",
    def_fr: "Inflammation de la peau entraînant des démangeaisons, des rougeurs et des fissures.",
    category: "Disease",
  },
]

// ── Mock Flashcards ──────────────────────────────────────────────────────────
export const FLASHCARDS: Flashcard[] = [
  {
    id: "f1",
    term_id: "1",
    front_text: "Cardiology",
    back_text: "Study of the heart and its diseases",
    is_ai_generated: false,
  },
  {
    id: "f2",
    term_id: "3",
    front_text: "Hepatitis",
    back_text: "Inflammation of the liver",
    is_ai_generated: false,
  },
  {
    id: "f3",
    term_id: "4",
    front_text: "Brady-",
    back_text: 'Prefix meaning "slow" (e.g. Bradycardia = slow heart rate)',
    is_ai_generated: true,
  },
  {
    id: "f4",
    term_id: "7",
    front_text: "Tachy-",
    back_text: 'Prefix meaning "fast/rapid" (e.g. Tachycardia = rapid heart rate)',
    is_ai_generated: true,
  },
  {
    id: "f5",
    term_id: "8",
    front_text: "-osis",
    back_text: 'Suffix meaning "abnormal condition or process" (e.g. Osteoporosis)',
    is_ai_generated: true,
  },
  {
    id: "f6",
    term_id: "2",
    front_text: "Nephro-",
    back_text: "Prefix relating to the kidney (Greek: nephros)",
    is_ai_generated: true,
  },
  {
    id: "f7",
    term_id: "5",
    front_text: "Pneumonia",
    back_text: "Lung infection causing inflammation of the air sacs (alveoli)",
    is_ai_generated: false,
  },
  {
    id: "f8",
    term_id: "9",
    front_text: "Neuro-",
    back_text: "Prefix relating to nerves or the nervous system (Greek: neuron)",
    is_ai_generated: true,
  },
]

// ── Mock Library ─────────────────────────────────────────────────────────────
export const LIBRARY_ITEMS: LibraryItem[] = [
  {
    id: "l1",
    category: "Listening",
    media_type: "YouTube",
    title: "Heart Anatomy Explained",
    url: "https://www.youtube.com/embed/CWFyxn0qDEU",
    description: "A detailed visual walkthrough of human heart anatomy for medical students.",
    duration: "12 min",
    summary_en:
      "This video covers the four chambers of the heart, the valves, and the coronary circulation. Key topics include the sinoatrial node as the natural pacemaker and the role of the atrioventricular node in regulating heart rhythm.",
    summary_fr:
      "Cette vidéo couvre les quatre cavités du cœur, les valvules et la circulation coronarienne. Les sujets clés incluent le nœud sinusal comme stimulateur cardiaque naturel et le rôle du nœud auriculo-ventriculaire.",
    summary_ar:
      "يغطي هذا الفيديو الغرف الأربع للقلب والصمامات والدورة التاجية. تشمل الموضوعات الرئيسية العقدة الجيبية الأذينية كجهاز ضبط الإيقاع الطبيعي.",
  },
  {
    id: "l2",
    category: "Listening",
    media_type: "Podcast",
    title: "Medical Terminology Podcast — Episode 12",
    url: "https://www.youtube.com/embed/u7DAvdXaOCg",
    description: "Root words and prefixes used in respiratory medicine.",
    duration: "25 min",
    summary_en:
      "Episode 12 focuses on respiratory terminology. Words like 'pneumo-', 'broncho-', and '-plasty' are broken down with clinical examples from pulmonology practice.",
    summary_fr:
      "L'épisode 12 se concentre sur la terminologie respiratoire. Des mots comme 'pneumo-' et 'broncho-' sont décortiqués avec des exemples cliniques de la pratique pneumologique.",
    summary_ar:
      "يركز الحلقة 12 على مصطلحات الجهاز التنفسي. يتم تحليل كلمات مثل 'pneumo-' و'broncho-' مع أمثلة سريرية من ممارسة طب الرئة.",
  },
  {
    id: "l3",
    category: "Reading",
    media_type: "PDF",
    title: "The Cardiovascular System — Clinical Overview",
    url: "#",
    description: "A comprehensive reading on heart disease, diagnosis, and treatment options.",
    duration: "15 min read",
    summary_en:
      "The article reviews ischemic heart disease, including angina pectoris and myocardial infarction. Diagnostic tools like ECG and echocardiography are discussed alongside pharmacological treatments including beta-blockers and statins.",
    summary_fr:
      "L'article passe en revue la cardiopathie ischémique, notamment l'angine de poitrine et l'infarctus du myocarde. Les outils diagnostiques comme l'ECG et l'échocardiographie sont discutés avec les traitements pharmacologiques.",
    summary_ar:
      "تستعرض المقالة أمراض القلب الإقفارية، بما في ذلك الذبحة الصدرية واحتشاء عضلة القلب. يتم مناقشة الأدوات التشخيصية مثل تخطيط القلب والإيكو مع العلاجات الدوائية.",
  },
  {
    id: "l4",
    category: "Reading",
    media_type: "PDF",
    title: "Renal Physiology for Beginners",
    url: "#",
    description: "Understanding kidney function, filtration, and common renal disorders.",
    duration: "20 min read",
    summary_en:
      "Covers glomerular filtration rate (GFR), tubular reabsorption, and secretion. Discusses acute kidney injury (AKI) and chronic kidney disease (CKD) using accessible language suitable for B1-B2 English learners.",
    summary_fr:
      "Couvre le débit de filtration glomérulaire (DFG), la réabsorption tubulaire et la sécrétion. Discute de l'insuffisance rénale aiguë (IRA) et de la maladie rénale chronique (MRC) en langage accessible.",
    summary_ar:
      "يغطي معدل الترشيح الكبيبي وإعادة امتصاص الأنابيب والإفراز. يناقش إصابة الكلى الحادة والمرض الكلوي المزمن بلغة في متناول الجميع.",
  },
  {
    id: "l5",
    category: "Listening",
    media_type: "YouTube",
    title: "Neuroscience: How the Brain Works",
    url: "https://www.youtube.com/embed/qCrwkPInCgA",
    description: "An accessible introduction to brain anatomy and neurological function.",
    duration: "18 min",
    summary_en:
      "This video introduces the major lobes of the brain, their functions, and how neurons communicate via synapses. The role of neurotransmitters like dopamine and serotonin is explained with clinical relevance.",
    summary_fr:
      "Cette vidéo présente les principaux lobes du cerveau, leurs fonctions et la communication neuronale via les synapses. Le rôle des neurotransmetteurs comme la dopamine et la sérotonine est expliqué.",
    summary_ar:
      "يقدم هذا الفيديو الفصوص الرئيسية للدماغ ووظائفها وكيفية تواصل الخلايا العصبية عبر المشابك. يُشرح دور الناقلات العصبية كالدوبامين والسيروتونين.",
  },
]

// ── Mock User Profile ─────────────────────────────────────────────────────────
export const MOCK_USER: UserProfile = {
  id: "u1",
  full_name: "Amina Benali",
  role: "student",
  xp_points: 2840,
  current_streak: 7,
  b2_progress: 62,
}

// ── Anagram words pool ───────────────────────────────────────────────────────
export const ANAGRAM_WORDS = [
  { word: "CARDIAC", hint: "Relating to the heart" },
  { word: "PLASMA", hint: "Liquid component of blood" },
  { word: "KIDNEY", hint: "Organ that filters blood" },
  { word: "NEURON", hint: "Nerve cell" },
  { word: "ARTERY", hint: "Blood vessel carrying blood from the heart" },
  { word: "CORNEA", hint: "Transparent front part of the eye" },
  { word: "FEMUR", hint: "Largest bone in the body" },
  { word: "MUCOSA", hint: "Moist tissue lining body cavities" },
  { word: "RETINA", hint: "Light-sensitive layer at the back of the eye" },
  { word: "AORTA", hint: "The main artery of the body" },
]

export function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
