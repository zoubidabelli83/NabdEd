"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, Volume2, ChevronDown, ChevronUp, Layers, CreditCard, Sparkles } from "lucide-react"
import { MEDICAL_TERMS, FLASHCARDS, type MedicalTerm } from "@/lib/nabd-data"
import { Input } from "@/components/ui/input"

type Tab = "dictionary" | "flashcards"

function MorphologyBadge({
  label,
  value,
  colorBorder,
  colorBg,
  colorText,
}: {
  label: string
  value: string
  colorBorder: string
  colorBg: string
  colorText: string
}) {
  if (!value) return null
  return (
    <div className={`flex flex-col items-center px-3 py-2 rounded-xl border-2 ${colorBorder} ${colorBg}`}>
      <span className={`text-[9px] font-bold uppercase tracking-widest ${colorText} opacity-70`}>{label}</span>
      <span className={`text-sm font-bold mt-0.5 ${colorText}`}>{value}</span>
    </div>
  )
}

function TermCard({ term }: { term: MedicalTerm }) {
  const [expanded, setExpanded] = useState(false)

  function speak() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(term.word)
      utter.lang = "en-US"
      utter.rate = 0.85
      utter.pitch = 1
      window.speechSynthesis.speak(utter)
    }
  }

  const hasMorphology = term.prefix || term.root || term.suffix

  return (
    <motion.div layout className="glass-card rounded-2xl overflow-hidden">
      <button
        className="w-full flex items-center gap-3 p-4 text-left"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-foreground text-base">{term.word}</span>
            <span className="text-xs text-muted-foreground font-mono">{term.phonetic}</span>
          </div>
          <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-teal-light text-primary px-2 py-0.5 rounded-full mt-1.5">
            {term.category}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            onClick={(e) => {
              e.stopPropagation()
              speak()
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                e.stopPropagation()
                speak()
              }
            }}
            className="w-8 h-8 rounded-full bg-teal-light flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
            aria-label={`Pronounce ${term.word}`}
            role="button"
            tabIndex={0}
          >
            <Volume2 className="w-4 h-4" />
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4 border-t border-border/50 pt-3">
              {/* Morphology view */}
              {hasMorphology && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-bold text-primary uppercase tracking-wide">Morphology Breakdown</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {term.prefix && (
                      <>
                        <MorphologyBadge
                          label="Prefix"
                          value={term.prefix}
                          colorBorder="border-primary/25"
                          colorBg="bg-teal-light"
                          colorText="text-primary"
                        />
                        {(term.root || term.suffix) && (
                          <span className="text-muted-foreground font-bold text-lg">+</span>
                        )}
                      </>
                    )}
                    {term.root && (
                      <>
                        <MorphologyBadge
                          label="Root"
                          value={term.root}
                          colorBorder="border-orange/25"
                          colorBg="bg-orange-light"
                          colorText="text-orange"
                        />
                        {term.suffix && (
                          <span className="text-muted-foreground font-bold text-lg">+</span>
                        )}
                      </>
                    )}
                    {term.suffix && (
                      <MorphologyBadge
                        label="Suffix"
                        value={term.suffix}
                        colorBorder="border-primary/25"
                        colorBg="bg-teal-light"
                        colorText="text-primary"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Definitions */}
              <div className="space-y-2">
                <div className="rounded-xl bg-teal-light/40 p-3 border border-primary/10">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary">EN</span>
                    <span className="text-[10px] text-muted-foreground">English</span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{term.def_en}</p>
                </div>
                <div className="rounded-xl bg-orange-light/40 p-3 border border-orange/10">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange">FR</span>
                    <span className="text-[10px] text-muted-foreground">Français</span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{term.def_fr}</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function FlashcardDeck() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

  const card = FLASHCARDS[currentIndex]

  function next() {
    setFlipped(false)
    setTimeout(() => setCurrentIndex((i) => (i + 1) % FLASHCARDS.length), 150)
  }

  function prev() {
    setFlipped(false)
    setTimeout(() => setCurrentIndex((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length), 150)
  }

  return (
    <div className="px-4 pt-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-foreground">Flashcard Deck</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Tap the card to reveal the answer</p>
        </div>
        <span className="text-sm font-bold text-muted-foreground bg-muted px-3 py-1 rounded-full">
          {currentIndex + 1} / {FLASHCARDS.length}
        </span>
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5 mb-6 justify-center flex-wrap">
        {FLASHCARDS.map((_, i) => (
          <button
            key={i}
            onClick={() => { setFlipped(false); setCurrentIndex(i) }}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === currentIndex ? "w-6 bg-primary" : "w-1.5 bg-border"
            }`}
            aria-label={`Go to card ${i + 1}`}
          />
        ))}
      </div>

      {/* Card with flip */}
      <div
        className="flashcard-scene w-full cursor-pointer mb-6 select-none"
        onClick={() => setFlipped((f) => !f)}
        role="button"
        aria-label={flipped ? "Flip to front" : "Flip to reveal answer"}
      >
        <div className={`flashcard-inner w-full h-52 ${flipped ? "flipped" : ""}`}>
          {/* Front face */}
          <div className="flashcard-face w-full h-full rounded-2xl teal-gradient flex flex-col items-center justify-center p-6 shadow-lg">
            {card.is_ai_generated && (
              <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/20 text-white px-2 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                <span className="text-[10px] font-bold">AI</span>
              </div>
            )}
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center mb-3">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <p className="text-white text-2xl font-bold text-center text-balance leading-tight">
              {card.front_text}
            </p>
            <p className="text-white/60 text-xs mt-3">Tap to reveal</p>
          </div>

          {/* Back face */}
          <div className="flashcard-back w-full h-full rounded-2xl bg-white border-2 border-orange/20 flex flex-col items-center justify-center p-6 shadow-lg">
            <div className="w-10 h-10 rounded-full bg-orange-light flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5 text-orange" />
            </div>
            <p className="text-foreground text-base font-semibold text-center leading-relaxed text-balance">
              {card.back_text}
            </p>
            <p className="text-muted-foreground text-xs mt-3">Tap to flip back</p>
          </div>
        </div>
      </div>

      {/* Navigation controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={prev}
          className="flex-1 py-3 rounded-xl border-2 border-border text-foreground font-semibold text-sm hover:border-primary hover:text-primary transition-colors"
        >
          Previous
        </button>
        <button
          onClick={next}
          className="flex-1 py-3 rounded-xl teal-gradient text-white font-bold text-sm shadow-sm"
        >
          Next Card
        </button>
      </div>

      <p className="text-center text-xs text-muted-foreground mt-4">
        {FLASHCARDS.length} cards · AI-generated &amp; manual
      </p>
    </div>
  )
}

export default function TerminologyLab() {
  const [activeTab, setActiveTab] = useState<Tab>("dictionary")
  const [query, setQuery] = useState("")

  const filtered = MEDICAL_TERMS.filter(
    (t) =>
      t.word.toLowerCase().includes(query.toLowerCase()) ||
      t.def_en.toLowerCase().includes(query.toLowerCase()) ||
      t.category.toLowerCase().includes(query.toLowerCase()) ||
      t.prefix.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full">
      {/* Section header */}
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-lg font-bold text-foreground">Terminology Lab</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Dictionary · Morphology · Flashcards</p>
      </div>

      {/* Tabs */}
      <div className="px-4 mb-3">
        <div className="flex gap-2 bg-muted rounded-xl p-1">
          {(["dictionary", "flashcards"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 capitalize ${
                activeTab === tab ? "bg-white text-primary shadow-sm" : "text-muted-foreground"
              }`}
            >
              {tab === "dictionary" ? "Dictionary" : "Flashcards"}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "dictionary" ? (
        <div className="flex-1 overflow-y-auto">
          {/* Search */}
          <div className="px-4 mb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search terms, categories, prefixes…"
                className="pl-9 bg-white border-border rounded-xl"
                aria-label="Search medical terms"
              />
            </div>
          </div>

          <div className="px-4 pb-8 space-y-3">
            <p className="text-xs text-muted-foreground font-medium">
              {filtered.length} term{filtered.length !== 1 ? "s" : ""} found
            </p>
            {filtered.map((term) => (
              <TermCard key={term.id} term={term} />
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-semibold">No terms match your search</p>
                <p className="text-xs mt-1">Try a different keyword or category</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <FlashcardDeck />
        </div>
      )}
    </div>
  )
}
