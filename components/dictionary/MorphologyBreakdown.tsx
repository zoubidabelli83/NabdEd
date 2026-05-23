"use client";

import { useMemo } from "react";
import { Volume2 } from "lucide-react";

interface MorphologyBreakdownProps {
  word: string;
  prefix: string;
  root: string;
  suffix: string;
}

const morphologyMeanings: Record<string, string> = {
  cardio: "Heart",
  neuro: "Nerve",
  gastro: "Stomach",
  hepato: "Liver",
  nephro: "Kidney",
  derm: "Skin",
  osteo: "Bone",
  arthro: "Joint",
  itis: "Inflammation",
  ology: "Study of",
  ectomy: "Surgical removal",
  emia: "Blood condition",
};

function speakText(text: string, rate: number): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  utterance.lang = "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function getMeaning(part: string): string {
  if (!part) {
    return "No morphology value";
  }

  const normalized = part.trim().toLowerCase();
  return morphologyMeanings[normalized] ?? "Medical morpheme";
}

export default function MorphologyBreakdown({
  word,
  prefix,
  root,
  suffix,
}: MorphologyBreakdownProps) {
  const items = useMemo(
    () => [
      { label: "Prefix", value: prefix, meaning: getMeaning(prefix) },
      { label: "Root", value: root, meaning: getMeaning(root) },
      { label: "Suffix", value: suffix, meaning: getMeaning(suffix) },
    ].filter((item) => item.value.trim().length > 0),
    [prefix, root, suffix]
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Morphology breakdown">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Morphology Breakdown</h2>
        <button
          type="button"
          onClick={() => speakText(word, 1)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          aria-label={`Speak full term ${word}`}
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          Speak Term
        </button>
      </div>

      <div className="mb-4">
        <button
          type="button"
          onClick={() => speakText(word, 1)}
          className="rounded-lg bg-teal-50 px-3 py-2 text-left text-lg font-bold text-teal-800 hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          aria-label={`Pronounce full term ${word} at normal speed`}
        >
          {word}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {items.length === 0 ? (
          <p className="text-sm text-slate-600">No morphology parts available.</p>
        ) : (
          items.map((item) => (
            <button
              key={`${item.label}-${item.value}`}
              type="button"
              onClick={() => speakText(item.value, 0.5)}
              title={item.meaning}
              className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-900 hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              aria-label={`${item.label} ${item.value}. Meaning: ${item.meaning}. Speak at slow speed`}
            >
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">{item.label}</span>
              <span>{item.value}</span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
