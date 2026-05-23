"use client"

import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  Sparkles,
  Volume2,
  ImageOff,
  Loader2,
  Globe,
  BookOpen,
  X,
  ArrowRight,
  Microscope,
} from "lucide-react"
import { Input } from "@/components/ui/input"

// ── Types ─────────────────────────────────────────────────────────────────────
interface TranslationResult {
  term: string
  phonetic: string
  category: string
  image_query: string
  en: {
    name: string
    definition: string
    synonyms: string[]
  }
  fr: {
    name: string
    definition: string
  }
  ar: {
    name: string
    definition: string
  }
  morphology: {
    prefix: string
    root: string
    suffix: string
    prefix_meaning: string
    root_meaning: string
    suffix_meaning: string
  }
  fun_fact: string
}

// ── Quick suggestion pills ────────────────────────────────────────────────────
const SUGGESTIONS = [
  "Heart", "Liver", "Kidney", "Lung", "Brain",
  "Pancreas", "Femur", "Aorta", "Neuron", "Spleen",
  "Cornea", "Retina", "Thyroid", "Appendix", "Trachea",
]

// ── Unsplash image helper ─────────────────────────────────────────────────────
function getMedicalImageUrl(query: string) {
  const encoded = encodeURIComponent(`anatomy ${query} medical`)
  return `https://source.unsplash.com/featured/600x400/?${encoded}`
}

// ── Language tab button ───────────────────────────────────────────────────────
function LangTab({
  lang,
  label,
  active,
  onClick,
}: {
  lang: string
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all duration-200 ${
        active
          ? "bg-white text-primary shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {lang}
      <span className="block text-[9px] font-normal opacity-70">{label}</span>
    </button>
  )
}

// ── Morphology chip ───────────────────────────────────────────────────────────
function MorphChip({
  label,
  value,
  meaning,
  color,
}: {
  label: string
  value: string
  meaning: string
  color: "teal" | "orange"
}) {
  if (!value) return null
  return (
    <div
      className={`flex flex-col rounded-xl p-2.5 border-2 ${
        color === "teal"
          ? "border-primary/20 bg-teal-light/50"
          : "border-orange/20 bg-orange-light/50"
      }`}
    >
      <span
        className={`text-[9px] font-black uppercase tracking-widest ${
          color === "teal" ? "text-primary" : "text-orange"
        }`}
      >
        {label}
      </span>
      <span
        className={`text-sm font-bold mt-0.5 ${
          color === "teal" ? "text-primary" : "text-orange"
        }`}
      >
        {value}
      </span>
      {meaning && (
        <span className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
          {meaning}
        </span>
      )}
    </div>
  )
}

// ── Image card with fallback ──────────────────────────────────────────────────
function TermImage({ query, term }: { query: string; term: string }) {
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="relative w-full h-48 rounded-2xl overflow-hidden bg-teal-light/30">
      {!loaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      )}
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <ImageOff className="w-8 h-8 opacity-40" />
          <span className="text-xs">Image unavailable</span>
        </div>
      ) : (
        <img
          src={getMedicalImageUrl(query)}
          alt={`Medical illustration of ${term} showing anatomical structure`}
          className={`w-full h-full object-cover transition-opacity duration-500 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setError(true)
            setLoaded(true)
          }}
          crossOrigin="anonymous"
        />
      )}
      {/* Overlay label */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
        <span className="text-white text-xs font-semibold capitalize">{term}</span>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function AIMedicalDictionary() {
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TranslationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeLang, setActiveLang] = useState<"en" | "fr" | "ar">("en")
  const inputRef = useRef<HTMLInputElement>(null)

async function lookup(term: string) {
  if (!term.trim()) return;
  
  setQuery(term);
  setLoading(true);
  setError(null);
  setResult(null);
  setActiveLang("en");

  // More strict system prompt
  const systemPrompt = `You are a medical dictionary AI. You MUST respond with ONLY valid JSON - no markdown, no code blocks, no extra text.

JSON Schema:
{
  "term": "exact term",
  "phonetic": "/pronunciation/",
  "category": "Organ",
  "image_query": "brain anatomy",
  "en": {
    "name": "Brain",
    "definition": "Definition here.",
    "synonyms": []
  },
  "fr": {
    "name": "Cerveau",
    "definition": "Définition en français."
  },
  "ar": {
    "name": "دماغ",
    "definition": "التعريف بالعربية."
  },
  "morphology": {
    "prefix": "",
    "root": "",
    "suffix": "",
    "prefix_meaning": "",
    "root_meaning": "",
    "suffix_meaning": ""
  },
  "fun_fact": "Interesting fact."
}

Respond with ONLY the JSON object. Start with { and end with }.`;

  try {
    const response = await fetch("/api/ai-assistant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemPrompt,
        messages: [
          {
            role: "user",
            content: `Look up the medical term: "${term.trim()}"`
          }
        ]
      })
    });

    const payload = await response.json();

    if (!response.ok || !payload.content) {
      const errorText = payload.error || payload.details || `API error: ${response.status}`;
      throw new Error(errorText);
    }

    const raw = payload.content;
    
    // Clean the response - remove markdown and extract JSON
    let cleaned = raw
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/gi, "")
      .trim();
    
    // Find JSON object if it's embedded in text
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }

    // Try to parse
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (parseError: unknown) {
      console.error('[NabdEd] JSON Parse Error:', parseError);
      console.error('[NabdEd] Raw response:', raw);
      console.error('[NabdEd] Cleaned:', cleaned);
      const parseMessage = parseError instanceof Error ? parseError.message : "Unknown JSON parse error";
      throw new Error(`Invalid JSON response from AI: ${parseMessage}`);
    }

    // Validate required fields
    if (!parsed.term || !parsed.en || !parsed.fr || !parsed.ar) {
      throw new Error('Incomplete response from AI - missing required fields');
    }

    setResult(parsed);
    
  } catch (err) {
    console.error("[NabdEd] Dictionary lookup failed:", err);
    const message = err instanceof Error ? err.message : "Unknown lookup error.";
    setError(`Could not look up this term. ${message}`);
  } finally {
    setLoading(false);
  }
}

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    lookup(query)
  }

  function speak(text: string, lang: "en-US" | "fr-FR" | "ar-SA") {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = lang
      utter.rate = 0.88
      window.speechSynthesis.speak(utter)
    }
  }

  const langMap = {
    en: { label: "English", locale: "en-US" as const, dir: "ltr" as const },
    fr: { label: "Français", locale: "fr-FR" as const, dir: "ltr" as const },
    ar: { label: "العربية", locale: "ar-SA" as const, dir: "rtl" as const },
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="px-4 pt-4 pb-3 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-7 h-7 rounded-lg teal-gradient flex items-center justify-center">
            <Microscope className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-bold text-foreground">AI Medical Dictionary</h1>
        </div>
        <p className="text-xs text-muted-foreground">
          Translate any medical term into French &amp; Arabic with image
        </p>
      </div>

      {/* ── Search bar ─────────────────────────────────────────────────── */}
      <div className="px-4 shrink-0">
        <form onSubmit={handleSubmit} className="relative flex gap-2">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type: Heart, Liver, Neuron…"
              className="pl-9 pr-9 bg-white border-border rounded-xl h-11 text-sm"
              aria-label="Search medical term"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  setResult(null)
                  setError(null)
                  inputRef.current?.focus()
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-11 px-4 rounded-xl teal-gradient text-white font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity shrink-0"
            aria-label="Look up term"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Look up</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* ── Scrollable content ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 pb-8">
        {/* Suggestions */}
        {!result && !loading && !error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4"
          >
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
              Quick suggestions
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => lookup(s)}
                  className="px-3 py-1.5 rounded-full bg-white border border-border text-sm text-foreground font-medium hover:border-primary hover:text-primary transition-colors shadow-sm"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Hero illustration */}
            <div className="mt-8 rounded-2xl teal-gradient p-6 text-center">
              <Globe className="w-10 h-10 text-white/80 mx-auto mb-3" />
              <p className="text-white font-bold text-base text-balance">
                Trilingual Medical Translator
              </p>
              <p className="text-white/70 text-xs mt-1.5 text-balance leading-relaxed">
                Get instant EN / FR / AR translations with anatomy images, morphology breakdown, and clinical definitions.
              </p>
              <div className="flex justify-center gap-3 mt-4">
                {["EN", "FR", "عر"].map((l) => (
                  <span
                    key={l}
                    className="bg-white/20 text-white font-bold text-xs px-3 py-1 rounded-full"
                  >
                    {l}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-5 space-y-4"
          >
            <div className="h-48 rounded-2xl bg-muted animate-pulse" />
            <div className="space-y-2">
              <div className="h-6 w-1/2 rounded-lg bg-muted animate-pulse" />
              <div className="h-4 w-3/4 rounded-lg bg-muted animate-pulse" />
              <div className="h-4 w-2/3 rounded-lg bg-muted animate-pulse" />
            </div>
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex-1 h-16 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
            <div className="h-20 rounded-xl bg-muted animate-pulse" />
          </motion.div>
        )}

        {/* Error */}
        {error && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 rounded-2xl bg-destructive/10 border border-destructive/20 p-5 text-center"
          >
            <p className="text-sm font-semibold text-destructive">{error}</p>
            <button
              onClick={() => lookup(query)}
              className="mt-3 px-4 py-2 rounded-xl teal-gradient text-white text-sm font-bold"
            >
              Try again
            </button>
          </motion.div>
        )}

        {/* Result card */}
        <AnimatePresence>
          {result && !loading && (
            <motion.div
              key={result.term}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="mt-5 space-y-4"
            >
              {/* Image */}
              <TermImage query={result.image_query} term={result.term} />

              {/* Term header */}
              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-black text-foreground capitalize">
                        {result.en.name}
                      </h2>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-teal-light text-primary px-2 py-0.5 rounded-full">
                        {result.category}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      {result.phonetic}
                    </p>
                    {result.en.synonyms?.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Also:{" "}
                        <span className="font-medium text-foreground">
                          {result.en.synonyms.join(", ")}
                        </span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => speak(result.en.name, "en-US")}
                    className="w-9 h-9 rounded-full bg-teal-light flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors shrink-0"
                    aria-label={`Pronounce ${result.en.name}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Language tabs */}
              <div className="glass-card rounded-2xl overflow-hidden">
                {/* Tab switcher */}
                <div className="flex gap-1 bg-muted/60 p-1 mx-3 mt-3 rounded-xl">
                  {(["en", "fr", "ar"] as const).map((lang) => (
                    <LangTab
                      key={lang}
                      lang={lang.toUpperCase()}
                      label={langMap[lang].label}
                      active={activeLang === lang}
                      onClick={() => setActiveLang(lang)}
                    />
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLang}
                    initial={{ opacity: 0, x: activeLang === "ar" ? -10 : 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="p-4"
                    dir={langMap[activeLang].dir}
                  >
                    {/* Name */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold mb-0.5">
                          {activeLang === "en"
                            ? "English Name"
                            : activeLang === "fr"
                            ? "Nom Français"
                            : "الاسم بالعربية"}
                        </p>
                        <p
                          className={`font-black text-primary ${
                            activeLang === "ar" ? "text-xl" : "text-lg"
                          }`}
                        >
                          {activeLang === "en"
                            ? result.en.name
                            : activeLang === "fr"
                            ? result.fr.name
                            : result.ar.name}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          speak(
                            activeLang === "en"
                              ? result.en.name
                              : activeLang === "fr"
                              ? result.fr.name
                              : result.ar.name,
                            langMap[activeLang].locale
                          )
                        }
                        className="w-8 h-8 rounded-full bg-orange-light flex items-center justify-center text-orange hover:bg-orange hover:text-white transition-colors shrink-0"
                        aria-label={`Pronounce in ${langMap[activeLang].label}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Definition */}
                    <div
                      className={`rounded-xl p-3 border mt-3 ${
                        activeLang === "ar"
                          ? "bg-orange-light/30 border-orange/15 text-right"
                          : "bg-teal-light/30 border-primary/10"
                      }`}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        {activeLang === "en"
                          ? "Definition"
                          : activeLang === "fr"
                          ? "Définition"
                          : "التعريف"}
                      </p>
                      <p
                        className={`text-sm text-foreground leading-relaxed ${
                          activeLang === "ar" ? "font-medium" : ""
                        }`}
                      >
                        {activeLang === "en"
                          ? result.en.definition
                          : activeLang === "fr"
                          ? result.fr.definition
                          : result.ar.definition}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Morphology breakdown */}
              {(result.morphology.prefix ||
                result.morphology.root ||
                result.morphology.suffix) && (
                <div className="glass-card rounded-2xl p-4">
                  <div className="flex items-center gap-1.5 mb-3">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <span className="text-xs font-bold text-primary uppercase tracking-wide">
                      Morphology Breakdown
                    </span>
                  </div>
                  <div className="flex items-stretch gap-2 flex-wrap">
                    {result.morphology.prefix && (
                      <>
                        <MorphChip
                          label="Prefix"
                          value={result.morphology.prefix}
                          meaning={result.morphology.prefix_meaning}
                          color="teal"
                        />
                        {(result.morphology.root || result.morphology.suffix) && (
                          <div className="flex items-center">
                            <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        )}
                      </>
                    )}
                    {result.morphology.root && (
                      <>
                        <MorphChip
                          label="Root"
                          value={result.morphology.root}
                          meaning={result.morphology.root_meaning}
                          color="orange"
                        />
                        {result.morphology.suffix && (
                          <div className="flex items-center">
                            <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        )}
                      </>
                    )}
                    {result.morphology.suffix && (
                      <MorphChip
                        label="Suffix"
                        value={result.morphology.suffix}
                        meaning={result.morphology.suffix_meaning}
                        color="teal"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Fun fact */}
              {result.fun_fact && (
                <div className="rounded-2xl bg-orange-light/40 border border-orange/15 p-4 flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange/15 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4 text-orange" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-orange uppercase tracking-wide mb-1">
                      Did you know?
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">
                      {result.fun_fact}
                    </p>
                  </div>
                </div>
              )}

              {/* Try another */}
              <button
                onClick={() => {
                  setResult(null)
                  setQuery("")
                  setError(null)
                  setTimeout(() => inputRef.current?.focus(), 100)
                }}
                className="w-full py-3 rounded-xl border-2 border-primary/20 text-primary font-bold text-sm hover:bg-teal-light/40 transition-colors"
              >
                Search another term
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
