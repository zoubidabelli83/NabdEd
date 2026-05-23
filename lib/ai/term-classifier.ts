import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { BodySystem } from "@/types/dictionary";

interface ClassifierResponse {
  system_name_en: string | null;
  confidence: number;
  rationale: string;
}

interface HFResponseItem {
  generated_text?: string;
}

function extractGeneratedText(payload: unknown): string {
  if (Array.isArray(payload)) {
    const first = payload[0] as HFResponseItem | undefined;
    return first?.generated_text?.trim() ?? "";
  }

  if (payload && typeof payload === "object" && "generated_text" in payload) {
    const item = payload as HFResponseItem;
    return item.generated_text?.trim() ?? "";
  }

  return "";
}

function extractJsonObject(raw: string): string | null {
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  return cleaned.slice(start, end + 1);
}

export async function classifyTermToSystem(termWord: string): Promise<string | null> {
  const hfApiToken = process.env.HF_API_TOKEN;
  const modelName = process.env.HF_MODEL || "microsoft/Phi-3-mini-4k-instruct";

  if (!hfApiToken || termWord.trim().length === 0) {
    return null;
  }

  const supabase = getSupabaseServerClient();
  const { data: systems, error } = await supabase
    .from("body_systems")
    .select("id, name_en, name_fr, name_ar, icon_name, color_hex, sort_order")
    .order("sort_order", { ascending: true });

  if (error || !systems || systems.length === 0) {
    return null;
  }

  const typedSystems = systems as BodySystem[];
  const allowedNames = typedSystems.map((s) => s.name_en);

  const systemPrompt = `
You are a medical linguistics classifier.
Task: classify one medical term into exactly one human body system using morphology (prefix/root/suffix), semantics, and clinical context.
Allowed systems (must use exact name): ${allowedNames.join(", ")}.

Return strict JSON only:
{
  "system_name_en": "one of allowed systems or null",
  "confidence": number from 0 to 100,
  "rationale": "brief reasoning"
}

Rules:
- If uncertain, set system_name_en to null.
- If confidence < 80, system_name_en should be null.
- Never output markdown.
- Return only a JSON object.
`.trim();

  const prompt = [
    "<|system|>",
    systemPrompt,
    "<|end|>",
    "<|user|>",
    `Term: "${termWord.trim()}"`,
    "<|end|>",
    "<|assistant|>",
  ].join("\n");

  const response = await fetch(`https://api-inference.huggingface.co/models/${modelName}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${hfApiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        temperature: 0.1,
        max_new_tokens: 300,
        return_full_text: false,
      },
      options: {
        wait_for_model: true,
        use_cache: false,
      },
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as unknown;
  const rawText = extractGeneratedText(payload);

  if (!rawText) {
    return null;
  }

  const jsonObject = extractJsonObject(rawText);
  if (!jsonObject) {
    return null;
  }

  let parsed: ClassifierResponse;
  try {
    parsed = JSON.parse(jsonObject) as ClassifierResponse;
  } catch {
    return null;
  }

  if (!parsed.system_name_en || parsed.confidence < 80) {
    return null;
  }

  const matched = typedSystems.find((system) => system.name_en === parsed.system_name_en);
  return matched ? matched.id : null;
}
