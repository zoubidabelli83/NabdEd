"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import BodySystemFilter from "@/components/dictionary/BodySystemFilter";
import TermCard from "@/components/dictionary/TermCard";
import type { BodySystem, MedicalTerm } from "@/types/dictionary";

interface DictionaryPageClientProps {
  systems: BodySystem[];
  initialTerms: MedicalTerm[];
}

export default function DictionaryPageClient({ systems, initialTerms }: DictionaryPageClientProps) {
  const [search, setSearch] = useState<string>("");
  const [selectedSystemId, setSelectedSystemId] = useState<string | null>(null);

  const visibleTerms = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    return initialTerms.filter((term) => {
      const matchesSystem = selectedSystemId ? term.body_system_id === selectedSystemId : true;
      const matchesSearch =
        normalized.length === 0 ||
        term.word.toLowerCase().includes(normalized) ||
        term.root.toLowerCase().includes(normalized) ||
        term.def_en.toLowerCase().includes(normalized);

      return matchesSystem && matchesSearch;
    });
  }, [initialTerms, search, selectedSystemId]);

  const systemById = useMemo(() => {
    return new Map(systems.map((system) => [system.id, system]));
  }, [systems]);

  return (
    <section aria-label="Dictionary content">
      <div className="mb-4">
        <label htmlFor="term-search" className="mb-2 block text-sm font-medium text-slate-700">
          Search terms
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="term-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by word, root, or definition..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            aria-label="Search medical terms"
          />
        </div>
      </div>

      <BodySystemFilter systems={systems} selectedSystemId={selectedSystemId} onSelect={setSelectedSystemId} />

      <div className="mt-5">
        {visibleTerms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No terms found</h2>
            <p className="mt-1 text-sm text-slate-600">Try another keyword or body system filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTerms.map((term) => {
              const system = systemById.get(term.body_system_id);
              return <TermCard key={term.id} term={term} systemColorHex={system?.color_hex ?? "#0f766e"} />;
            })}
          </div>
        )}
      </div>
    </section>
  );
}
