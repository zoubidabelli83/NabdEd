import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AnagramInsert,
  AnagramRecord,
  BriefExamInsert,
  BriefExamRecord,
  FlashcardInsert,
  FlashcardRecord,
  ModuleRecord,
  ProfileRecord,
  SignupProfilePayload,
  Difficulty,
} from "@/types/profile";

export async function getCurrentProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<ProfileRecord | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, role, is_validated, university, faculty, student_id_number, academic_year, created_at"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as ProfileRecord | null) ?? null;
}

export async function upsertSignupProfile(
  supabase: SupabaseClient,
  userId: string,
  payload: SignupProfilePayload
): Promise<void> {
  const { data: existingProfile, error: existingError } = await supabase
    .from("profiles")
    .select("id, role, is_validated")
    .eq("id", userId)
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }

  const preservedRole = existingProfile?.role ?? payload.role;

  const profileRow = {
    id: userId,
    full_name: payload.full_name,
    role: preservedRole,
    is_validated: existingProfile?.is_validated ?? false,
    university:
      preservedRole === "student"
        ? payload.university ?? null
        : null,
    faculty:
      preservedRole === "student"
        ? payload.faculty ?? null
        : null,
    student_id_number:
      preservedRole === "student"
        ? payload.student_id_number ?? null
        : null,
    academic_year:
      preservedRole === "student"
        ? payload.academic_year ?? null
        : null,
  };

  const { error } = await supabase
    .from("profiles")
    .upsert(profileRow, { onConflict: "id" });

  if (error) {
    throw error;
  }
}

export async function listPendingProfiles(
  supabase: SupabaseClient
): Promise<ProfileRecord[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, role, is_validated, university, faculty, student_id_number, academic_year, created_at"
    )
    .eq("is_validated", false)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data as ProfileRecord[]) ?? [];
}

export async function validateProfile(
  supabase: SupabaseClient,
  profileId: string
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ is_validated: true })
    .eq("id", profileId);

  if (error) {
    throw error;
  }
}

export async function listModules(
  supabase: SupabaseClient
): Promise<ModuleRecord[]> {
  const { data, error } = await supabase
    .from("modules")
    .select("id, name, year_level, created_at")
    .order("year_level", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw error;
  }

  return (data as ModuleRecord[]) ?? [];
}

export async function createFlashcard(
  supabase: SupabaseClient,
  payload: FlashcardInsert
): Promise<void> {
  const { error } = await supabase.from("flashcards").insert(payload);

  if (error) {
    throw error;
  }
}

export async function createAnagram(
  supabase: SupabaseClient,
  payload: AnagramInsert
): Promise<void> {
  const { error } = await supabase.from("anagrams").insert(payload);

  if (error) {
    throw error;
  }
}

export async function createBriefExam(
  supabase: SupabaseClient,
  payload: BriefExamInsert
): Promise<void> {
  const { error } = await supabase.from("brief_exams").insert(payload);

  if (error) {
    throw error;
  }
}

export async function listFlashcards(
  supabase: SupabaseClient,
  moduleId: string,
  difficulty?: Difficulty
): Promise<FlashcardRecord[]> {
  let query = supabase
    .from("flashcards")
    .select("id, module_id, difficulty, front_text, back_text, created_by, created_at, updated_at")
    .eq("module_id", moduleId)
    .order("created_at", { ascending: false });

  if (difficulty) {
    query = query.eq("difficulty", difficulty);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as FlashcardRecord[]) ?? [];
}

export async function updateFlashcard(
  supabase: SupabaseClient,
  id: string,
  payload: Pick<FlashcardInsert, "difficulty" | "front_text" | "back_text">
): Promise<void> {
  const { error } = await supabase
    .from("flashcards")
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function deleteFlashcard(
  supabase: SupabaseClient,
  id: string
): Promise<void> {
  const { error } = await supabase.from("flashcards").delete().eq("id", id);
  if (error) throw error;
}

export async function listAnagrams(
  supabase: SupabaseClient,
  moduleId: string,
  difficulty?: Difficulty
): Promise<AnagramRecord[]> {
  let query = supabase
    .from("anagrams")
    .select("id, module_id, difficulty, scrambled_word, correct_word, hint, created_by, created_at, updated_at")
    .eq("module_id", moduleId)
    .order("created_at", { ascending: false });

  if (difficulty) {
    query = query.eq("difficulty", difficulty);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as AnagramRecord[]) ?? [];
}

export async function updateAnagram(
  supabase: SupabaseClient,
  id: string,
  payload: Pick<AnagramInsert, "difficulty" | "scrambled_word" | "correct_word" | "hint">
): Promise<void> {
  const { error } = await supabase
    .from("anagrams")
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function deleteAnagram(
  supabase: SupabaseClient,
  id: string
): Promise<void> {
  const { error } = await supabase.from("anagrams").delete().eq("id", id);
  if (error) throw error;
}

export async function listBriefExams(
  supabase: SupabaseClient,
  moduleId: string
): Promise<BriefExamRecord[]> {
  const { data, error } = await supabase
    .from("brief_exams")
    .select("id, module_id, title, questions_json, created_by, created_at, updated_at")
    .eq("module_id", moduleId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as BriefExamRecord[]) ?? [];
}

export async function updateBriefExam(
  supabase: SupabaseClient,
  id: string,
  payload: Pick<BriefExamInsert, "title" | "questions_json">
): Promise<void> {
  const { error } = await supabase
    .from("brief_exams")
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function deleteBriefExam(
  supabase: SupabaseClient,
  id: string
): Promise<void> {
  const { error } = await supabase.from("brief_exams").delete().eq("id", id);
  if (error) throw error;
}
