"use client";

import Link from "next/link";
import type { MedicalTerm } from "@/types/dictionary";

interface TermCardProps {
  term: MedicalTerm;
  systemColorHex: string;
}

function difficultyClasses(level: MedicalTerm["difficulty"]): string {
  switch (level) {
    case "beginner":
      return "bg-emerald-100 text-emerald-800";
    case "advanced":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export default function TermCard({ term, systemColorHex }: TermCardProps) {
  return (
    <Link
      href={`/dictionary/${term.id}`}
      className="group block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-transform duration-200 hover:-translate-y-1 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      aria-label={`Open details for ${term.word}`}
    >
      <div className="mb-3 h-1.5 w-full rounded-full" style={{ backgroundColor: systemColorHex }} aria-hidden="true" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 group-hover:text-teal-700">{term.word}</h3>
          {term.phonetic ? <p className="mt-1 text-sm text-slate-600">/{term.phonetic}/</p> : null}
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${difficultyClasses(term.difficulty)}`}
          aria-label={`Difficulty ${term.difficulty}`}
        >
          {term.difficulty}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-slate-700">{term.def_en}</p>
    </Link>
  );
}
