import type { BodySystem, MedicalTerm } from "@/types/dictionary";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function getBodySystems(): Promise<BodySystem[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("body_systems")
    .select("id, name_en, name_fr, name_ar, icon_name, color_hex, sort_order")
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch body systems: ${error.message}`);
  }

  return (data ?? []) as BodySystem[];
}

export async function getTermsBySystem(systemId: string): Promise<MedicalTerm[]> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("medical_dictionary")
    .select(
      "id, word, phonetic, prefix, root, suffix, def_en, def_fr, def_ar, body_system_id, difficulty, audio_url, example_en, created_by, created_at"
    )
    .eq("body_system_id", systemId)
    .order("word", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch terms by system: ${error.message}`);
  }

  return (data ?? []) as MedicalTerm[];
}

export async function searchTerms(query: string, systemId?: string): Promise<MedicalTerm[]> {
  const supabase = getSupabaseServerClient();
  const normalizedQuery = query.trim();

  let chain = supabase
    .from("medical_dictionary")
    .select(
      "id, word, phonetic, prefix, root, suffix, def_en, def_fr, def_ar, body_system_id, difficulty, audio_url, example_en, created_by, created_at"
    );

  if (systemId) {
    chain = chain.eq("body_system_id", systemId);
  }

  if (normalizedQuery.length > 0) {
    chain = chain.or(
      `word.ilike.%${normalizedQuery}%,root.ilike.%${normalizedQuery}%,def_en.ilike.%${normalizedQuery}%`
    );
  }

  const { data, error } = await chain.order("word", { ascending: true });

  if (error) {
    throw new Error(`Failed to search terms: ${error.message}`);
  }

  return (data ?? []) as MedicalTerm[];
}

export async function getTermById(termId: string): Promise<MedicalTerm | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("medical_dictionary")
    .select(
      `
      id, word, phonetic, prefix, root, suffix, def_en, def_fr, def_ar, body_system_id, difficulty, audio_url, example_en, created_by, created_at,
      body_system:body_systems(id, name_en, name_fr, name_ar, icon_name, color_hex, sort_order)
      `
    )
    .eq("id", termId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch term: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const normalizedBodySystem = Array.isArray(data.body_system)
    ? data.body_system[0]
    : data.body_system;

  return {
    ...data,
    body_system: normalizedBodySystem,
  } as MedicalTerm;
}
