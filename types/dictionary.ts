export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export interface BodySystem {
  id: string;
  name_en: string;
  name_fr: string;
  name_ar: string;
  icon_name: string;
  color_hex: string;
  sort_order: number;
}

export interface MedicalTerm {
  id: string;
  word: string;
  phonetic: string | null;
  prefix: string;
  root: string;
  suffix: string;
  def_en: string;
  def_fr: string;
  def_ar: string;
  body_system_id: string;
  difficulty: DifficultyLevel;
  audio_url: string | null;
  example_en: string;
  created_by: string | null;
  created_at: string;
  body_system?: BodySystem;
}

export interface TermFilter {
  search: string;
  systemId: string | null;
  difficulty?: DifficultyLevel | null;
}
