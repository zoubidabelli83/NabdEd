export type UserRole = "student" | "teacher" | "admin";

export type AcademicYear = "1st year" | "2nd year" | "3rd year";

export type Difficulty = "easy" | "moderate" | "hard";

export interface ProfileRecord {
  id: string;
  full_name: string | null;
  role: UserRole;
  is_validated: boolean;
  university: string | null;
  faculty: string | null;
  student_id_number: string | null;
  academic_year: AcademicYear | null;
  created_at?: string;
}

export interface ModuleRecord {
  id: string;
  name: string;
  year_level: AcademicYear;
  created_at?: string;
}

export interface FlashcardInsert {
  module_id: string;
  difficulty: Difficulty;
  front_text: string;
  back_text: string;
  created_by: string;
}

export interface FlashcardRecord extends FlashcardInsert {
  id: string;
  created_at?: string;
  updated_at?: string;
}

export interface AnagramInsert {
  module_id: string;
  difficulty: Difficulty;
  scrambled_word: string;
  correct_word: string;
  hint: string;
  created_by: string;
}

export interface AnagramRecord extends AnagramInsert {
  id: string;
  created_at?: string;
  updated_at?: string;
}

export interface BriefExamInsert {
  module_id: string;
  title: string;
  questions_json: unknown;
  created_by: string;
}

export interface BriefExamRecord extends BriefExamInsert {
  id: string;
  created_at?: string;
  updated_at?: string;
}

export interface SignupProfilePayload {
  full_name: string;
  role: Exclude<UserRole, "admin">;
  university?: string | null;
  faculty?: string | null;
  student_id_number?: string | null;
  academic_year?: AcademicYear | null;
}
