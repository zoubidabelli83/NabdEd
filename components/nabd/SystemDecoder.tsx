"use client"

import { useEffect, useMemo, useState } from "react"
import { Activity, Dna, Loader2 } from "lucide-react"
import { getSupabaseClient } from "@/lib/supabaseClient"
import SystemSelector from "./decoder/SystemSelector"
import StructuralBreakdownCard from "./decoder/StructuralBreakdownCard"
import DecoderErrorBoundary from "./decoder/DecoderErrorBoundary"

type DictionaryRow = {
  id?: string | number
  word?: string | null
  system_name?: string | null
  organ_name?: string | null
  prefix?: string | null
  root?: string | null
  suffix?: string | null
  prefix_meaning?: string | null
  root_meaning?: string | null
  suffix_meaning?: string | null
}

const DEFAULT_SYSTEMS = ["Cardiovascular", "Respiratory", "Nervous", "Digestive"]

function DecoderContent() {
  const [systems, setSystems] = useState<string[]>(DEFAULT_SYSTEMS)
  const [activeSystem, setActiveSystem] = useState<string>(DEFAULT_SYSTEMS[0])
  const [rows, setRows] = useState<DictionaryRow[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function fetchSystems() {
      try {
        setIsLoading(true)
        setError(null)

        const supabase = getSupabaseClient()
        const { data, error } = await supabase
          .from("medical_dictionary")
          .select("system_name, organ_name")
          .limit(200)

        if (error) throw error
        if (cancelled) return

        const extracted = (data ?? [])
          .map((row: { system_name?: string | null; organ_name?: string | null }) =>
            (row.system_name || row.organ_name || "").trim()
          )
          .filter(Boolean)

        const unique = Array.from(new Set(extracted))
        if (unique.length > 0) {
          setSystems(unique)
          setActiveSystem((prev) => (unique.includes(prev) ? prev : unique[0]))
        } else {
          setSystems(DEFAULT_SYSTEMS)
          setActiveSystem(DEFAULT_SYSTEMS[0])
        }
      } catch (e) {
        console.error("[SystemDecoder] Failed to fetch systems:", e)
        if (!cancelled) setError("Could not load available body systems.")
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    fetchSystems()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function fetchTerms() {
      try {
        setIsLoading(true)
        setError(null)

        const supabase = getSupabaseClient()
        const { data, error } = await supabase
          .from("medical_dictionary")
          .select(
            "id, word, system_name, organ_name, prefix, root, suffix, prefix_meaning, root_meaning, suffix_meaning"
          )
          .or(`system_name.eq.${activeSystem},organ_name.eq.${activeSystem}`)
          .limit(40)

        if (error) throw error
        if (cancelled) return

        setRows((data ?? []) as DictionaryRow[])
      } catch (e) {
        console.error("[SystemDecoder] Failed to fetch terms:", e)
        if (!cancelled) setError("Unable to fetch morphology data for the selected system.")
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    fetchTerms()
    return () => {
      cancelled = true
    }
  }, [activeSystem])

  const highlightedCard = useMemo(() => {
    const cardiovascular = rows.find((r) =>
      (r.system_name || r.organ_name || "").toLowerCase().includes("cardio")
    )
    if (cardiovascular) return cardiovascular

    const fallback = rows[0]
    if (fallback) return fallback

    return {
      word: "Myocardium",
      prefix: "Myo-",
      root: "Cardi",
      suffix: "-um",
      prefix_meaning: "Muscle",
      root_meaning: "Heart",
      suffix_meaning: "Structure",
      system_name: "Cardiovascular",
    } as DictionaryRow
  }, [rows])

  return (
    <section className="px-4 pb-8 pt-4 space-y-4 sm:space-y-5">
      <header className="rounded-2xl border border-[#008080]/15 bg-gradient-to-br from-[#008080]/10 to-white p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-[#008080] p-2 text-white">
            <Dna className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">System Decoder</h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Decode morphology by anatomical system and reinforce clinical vocabulary.
            </p>
          </div>
        </div>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#008080] mb-2">
          Body Systems
        </p>
        <SystemSelector systems={systems} activeSystem={activeSystem} onSelect={setActiveSystem} />
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-700">Database fetch issue</p>
          <p className="text-xs sm:text-sm text-red-600 mt-1">{error}</p>
        </div>
      ) : isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-center justify-center gap-2 text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading system structures...</span>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-[#008080]" />
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Structural Breakdown · {activeSystem}
              </p>
            </div>
            <StructuralBreakdownCard
              term={highlightedCard.word || "Unnamed term"}
              prefix={highlightedCard.prefix || ""}
              prefixMeaning={highlightedCard.prefix_meaning || ""}
              root={highlightedCard.root || ""}
              rootMeaning={highlightedCard.root_meaning || ""}
              suffix={highlightedCard.suffix || ""}
              suffixMeaning={highlightedCard.suffix_meaning || ""}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-3">Decoded Terms</h2>
            {rows.length === 0 ? (
              <p className="text-sm text-slate-600">
                No entries found for this system yet. Try another system.
              </p>
            ) : (
              <ul className="space-y-2">
                {rows.map((row, index) => (
                  <li
                    key={`${row.id ?? row.word ?? "term"}-${index}`}
                    className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                  >
                    <p className="text-sm font-semibold text-slate-900">{row.word || "Unnamed term"}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      <span className="font-semibold">Prefix:</span> {row.prefix || "—"} ·{" "}
                      <span className="font-semibold">Root:</span> {row.root || "—"} ·{" "}
                      <span className="font-semibold">Suffix:</span> {row.suffix || "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default function SystemDecoder() {
  return (
    <DecoderErrorBoundary>
      <DecoderContent />
    </DecoderErrorBoundary>
  )
}
