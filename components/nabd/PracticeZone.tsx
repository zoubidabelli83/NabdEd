"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Mic,
  Volume2,
  RotateCcw,
  CheckCircle,
  XCircle,
  Trophy,
  Puzzle,
  ChevronRight,
} from "lucide-react"
import { MEDICAL_TERMS, ANAGRAM_WORDS, shuffleArray } from "@/lib/nabd-data"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { listModules, listFlashcards, listAnagrams } from "@/lib/supabase/queries/curriculum"
import type { Difficulty, ModuleRecord, FlashcardRecord, AnagramRecord } from "@/types/profile"

type PracticeTab = "pronunciation" | "anagram"

// ── Pronunciation Section ────────────────────────────────────────────────────
function PronunciationSection() {
  const supabase = getSupabaseClient()
  const lastSubmittedScoreRef = useRef<number | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null)
  const [score, setScore] = useState(0)
  const [attempts, setAttempts] = useState(0)

  const term = MEDICAL_TERMS[currentIndex % MEDICAL_TERMS.length]

  function speak() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(term.word)
      utter.lang = "en-US"
      utter.rate = 0.8
      utter.pitch = 1
      window.speechSynthesis.speak(utter)
    }
  }

  function startListening() {
    if (isListening) return
    setIsListening(true)
    setFeedback(null)

    const hasSpeechRecognition =
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)

    if (hasSpeechRecognition) {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      const recognition = new SpeechRecognition()
      recognition.lang = "en-US"
      recognition.interimResults = false
      recognition.maxAlternatives = 5

      recognition.onresult = (event: any) => {
        setIsListening(false)
        setAttempts((a) => a + 1)
        const results: string[] = Array.from(event.results[0]).map(
          (r: any) => r.transcript.toLowerCase()
        )
        const isCorrect = results.some((r) =>
          r.includes(term.word.toLowerCase())
        )
        setFeedback(isCorrect ? "correct" : "wrong")
        if (isCorrect) setScore((s) => s + 10)
      }

      recognition.onerror = () => {
        setIsListening(false)
        setAttempts((a) => a + 1)
        // Simulate result for demo when mic is blocked
        const isCorrect = Math.random() > 0.3
        setFeedback(isCorrect ? "correct" : "wrong")
        if (isCorrect) setScore((s) => s + 10)
      }

      recognition.onend = () => setIsListening(false)
      recognition.start()

      // Safety timeout
      setTimeout(() => recognition.stop(), 6000)
    } else {
      // Fallback simulation
      setTimeout(() => {
        setIsListening(false)
        setAttempts((a) => a + 1)
        const isCorrect = Math.random() > 0.35
        setFeedback(isCorrect ? "correct" : "wrong")
        if (isCorrect) setScore((s) => s + 10)
      }, 2200)
    }
  }

  async function submitScoreIfImproved(nextScore: number) {
    try {
      if (!nextScore || nextScore <= 0) return
      if (lastSubmittedScoreRef.current === nextScore) return

      const { error } = await supabase.rpc("submit_game_score", {
        p_game_type: "Quiz",
        p_score: nextScore,
      })

      if (error) {
        console.error("[NabdEd] Failed to submit Quiz score:", error)
        return
      }

      lastSubmittedScoreRef.current = nextScore
    } catch (err) {
      console.error("[NabdEd] Unexpected Quiz score submit error:", err)
    }
  }

  function nextTerm() {
    setFeedback(null)
    setCurrentIndex((i) => (i + 1) % MEDICAL_TERMS.length)
  }

  const termNumber = (currentIndex % MEDICAL_TERMS.length) + 1

  return (
    <div className="px-4 pt-4 pb-8 space-y-5">
      {/* Score header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Listen &amp; Repeat</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {termNumber} of {MEDICAL_TERMS.length} terms
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-teal-light text-primary px-3 py-1.5 rounded-full">
          <Trophy className="w-4 h-4" />
          <span className="text-sm font-bold">{score} pts</span>
        </div>
      </div>

      {/* Word display card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={term.word}
          initial={{ opacity: 0, scale: 0.95, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -6 }}
          className="teal-gradient rounded-2xl p-6 text-center relative overflow-hidden shadow-md"
        >
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-2 right-4 w-24 h-24 rounded-full bg-white/8" />
            <div className="absolute -bottom-4 left-4 w-16 h-16 rounded-full bg-white/8" />
          </div>
          <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">
            Pronounce this word
          </p>
          <h2 className="text-3xl font-bold text-white mb-2">{term.word}</h2>
          <p className="text-white/70 font-mono text-sm">{term.phonetic}</p>
          <div className="mt-3 inline-block px-3 py-1 bg-white/15 rounded-full">
            <span className="text-white/80 text-xs font-semibold">{term.category}</span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Definition hint */}
      <div className="glass-card rounded-xl p-3.5">
        <p className="text-[10px] font-bold text-primary uppercase tracking-wide mb-1">Definition</p>
        <p className="text-xs text-foreground leading-relaxed">{term.def_en}</p>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3">
        <button
          onClick={speak}
          className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-teal-light text-primary font-bold text-sm hover:bg-primary hover:text-white transition-colors"
        >
          <Volume2 className="w-5 h-5" />
          Listen
        </button>

        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={startListening}
          disabled={isListening}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all ${
            isListening
              ? "bg-orange text-white"
              : "teal-gradient text-white"
          }`}
        >
          {isListening ? (
            <>
              <span className="w-4 h-4 rounded-full bg-white animate-ping" />
              Listening…
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              Speak
            </>
          )}
        </motion.button>
      </div>

      {/* Feedback */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`rounded-xl p-4 flex items-start gap-3 ${
              feedback === "correct"
                ? "bg-green-50 border border-green-200"
                : "bg-red-50 border border-red-200"
            }`}
          >
            {feedback === "correct" ? (
              <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            )}
            <div>
              <p className={`font-bold text-sm ${feedback === "correct" ? "text-green-700" : "text-red-600"}`}>
                {feedback === "correct"
                  ? "Excellent! +10 XP earned"
                  : "Not quite — listen again carefully"}
              </p>
              <p className="text-xs mt-0.5 text-muted-foreground">
                {feedback === "correct"
                  ? `You correctly pronounced "${term.word}"`
                  : `The correct pronunciation is: ${term.phonetic}`}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Next button */}
      {feedback && (
        <motion.button
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={nextTerm}
          className="w-full py-3 rounded-xl border-2 border-primary text-primary font-bold text-sm flex items-center justify-center gap-2 hover:bg-teal-light transition-colors"
        >
          Next Word
          <ChevronRight className="w-4 h-4" />
        </motion.button>
      )}

      <p className="text-center text-xs text-muted-foreground">
        {attempts} attempt{attempts !== 1 ? "s" : ""} this session
      </p>
    </div>
  )
}

// ── Anagram Game ──────────────────────────────────────────────────────────────
function AnagramGame() {
  const supabase = getSupabaseClient()
  const lastSubmittedScoreRef = useRef<number | null>(null)
  const [wordIndex, setWordIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [selected, setSelected] = useState<{ letter: string; idx: number }[]>([])
  const [shuffled, setShuffled] = useState<string[]>(() =>
    shuffleArray(ANAGRAM_WORDS[0].word.split(""))
  )
  const [result, setResult] = useState<"correct" | "wrong" | null>(null)
  const [totalCorrect, setTotalCorrect] = useState(0)

  const current = ANAGRAM_WORDS[wordIndex % ANAGRAM_WORDS.length]

  const loadWord = useCallback((index: number) => {
    const w = ANAGRAM_WORDS[index % ANAGRAM_WORDS.length]
    setShuffled(shuffleArray(w.word.split("")))
    setSelected([])
    setResult(null)
  }, [])

  function selectLetter(letter: string, idx: number) {
    if (selected.find((s) => s.idx === idx)) return
    setSelected((prev) => [...prev, { letter, idx }])
  }

  function removeLetter(selIdx: number) {
    setSelected((prev) => prev.filter((_, i) => i !== selIdx))
  }

  async function submitScoreIfImproved(nextScore: number) {
    try {
      if (!nextScore || nextScore <= 0) return
      if (lastSubmittedScoreRef.current === nextScore) return

      const { error } = await supabase.rpc("submit_game_score", {
        p_game_type: "Anagram",
        p_score: nextScore,
      })

      if (error) {
        console.error("[NabdEd] Failed to submit Anagram score:", error)
        return
      }

      lastSubmittedScoreRef.current = nextScore
    } catch (err) {
      console.error("[NabdEd] Unexpected Anagram score submit error:", err)
    }
  }

  function checkAnswer() {
    const answer = selected.map((s) => s.letter).join("")
    if (answer === current.word) {
      setResult("correct")
      setScore((s) => {
        const next = s + 50
        void submitScoreIfImproved(next)
        return next
      })
      setTotalCorrect((c) => c + 1)
    } else {
      setResult("wrong")
    }
  }

  function nextWord() {
    const next = wordIndex + 1
    setWordIndex(next)
    loadWord(next)
  }

  function resetCurrent() {
    setSelected([])
    setResult(null)
  }

  const isLetterSelected = (idx: number) => selected.some((s) => s.idx === idx)
  const isReadyToCheck = selected.length === current.word.length && !result

  return (
    <div className="px-4 pt-4 pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Anagram Game</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {totalCorrect} correct · Word {(wordIndex % ANAGRAM_WORDS.length) + 1} of {ANAGRAM_WORDS.length}
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-orange-light text-orange px-3 py-1.5 rounded-full">
          <Trophy className="w-4 h-4" />
          <span className="text-sm font-bold">{score} pts</span>
        </div>
      </div>

      {/* Hint card */}
      <div className="teal-gradient rounded-2xl p-4 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-20 h-20 rounded-full bg-white/8 -translate-y-6 translate-x-6" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <Puzzle className="w-4 h-4 text-orange" />
            <span className="text-white/70 text-xs font-bold uppercase tracking-wider">
              Unscramble the medical term
            </span>
          </div>
          <p className="text-white font-semibold text-sm">{current.hint}</p>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-white/50 text-xs">{current.word.length} letters</span>
            <div className="flex gap-1">
              {current.word.split("").map((_, i) => (
                <div key={i} className="w-5 h-1 rounded-full bg-white/20" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Answer slots */}
      <div>
        <p className="text-xs text-muted-foreground mb-2 font-bold uppercase tracking-wide">
          Your answer
        </p>
        <div className="flex gap-2 flex-wrap min-h-[44px] items-center">
          {selected.length === 0 ? (
            <div className="flex-1 h-11 rounded-xl border-2 border-dashed border-border flex items-center justify-center">
              <p className="text-xs text-muted-foreground">Tap letters below to form the word</p>
            </div>
          ) : (
            selected.map((s, i) => (
              <motion.button
                key={`sel-${i}-${s.idx}`}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.88 }}
                onClick={() => removeLetter(i)}
                className="w-10 h-10 rounded-xl teal-gradient text-white font-bold text-base shadow-sm"
                aria-label={`Remove letter ${s.letter}`}
              >
                {s.letter}
              </motion.button>
            ))
          )}
        </div>
      </div>

      {/* Scrambled letters pool */}
      <div>
        <p className="text-xs text-muted-foreground mb-2 font-bold uppercase tracking-wide">
          Available letters
        </p>
        <div className="flex gap-2 flex-wrap">
          {shuffled.map((letter, idx) => {
            const isUsed = isLetterSelected(idx)
            return (
              <motion.button
                key={`l-${idx}`}
                whileTap={{ scale: 0.85 }}
                onClick={() => !isUsed && selectLetter(letter, idx)}
                disabled={isUsed}
                className={`w-10 h-10 rounded-xl font-bold text-base transition-all ${
                  isUsed
                    ? "bg-muted text-muted-foreground opacity-40 cursor-not-allowed"
                    : "bg-white border-2 border-primary/30 text-primary shadow-sm hover:bg-teal-light hover:border-primary"
                }`}
                aria-label={isUsed ? `Letter ${letter} used` : `Select letter ${letter}`}
              >
                {isUsed ? "_" : letter}
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Check answer button */}
      <AnimatePresence>
        {isReadyToCheck && (
          <motion.button
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={checkAnswer}
            className="w-full py-3.5 rounded-xl teal-gradient text-white font-bold text-sm shadow-md"
          >
            Check Answer
          </motion.button>
        )}
      </AnimatePresence>

      {/* Feedback */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`rounded-xl p-4 flex items-start gap-3 ${
              result === "correct"
                ? "bg-green-50 border border-green-200"
                : "bg-red-50 border border-red-200"
            }`}
          >
            {result === "correct" ? (
              <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <p className={`font-bold text-sm ${result === "correct" ? "text-green-700" : "text-red-600"}`}>
                {result === "correct"
                  ? `Correct! "${current.word}" — +50 pts`
                  : `Not quite. The answer is "${current.word}"`}
              </p>
            </div>
            <button
              onClick={nextWord}
              className="text-xs font-bold text-primary hover:underline shrink-0"
            >
              Next
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset button */}
      <button
        onClick={resetCurrent}
        className="w-full py-2.5 rounded-xl border border-border text-muted-foreground text-sm flex items-center justify-center gap-2 hover:text-primary hover:border-primary transition-colors"
      >
        <RotateCcw className="w-4 h-4" />
        Clear &amp; Reset
      </button>
    </div>
  )
}

// ── PracticeZone Shell ────────────────────────────────────────────────────────
export default function PracticeZone() {
  const supabase = getSupabaseClient()
  const [tab, setTab] = useState<PracticeTab>("pronunciation")
  const [difficulty, setDifficulty] = useState<Difficulty>("easy")
  const [modules, setModules] = useState<ModuleRecord[]>([])
  const [moduleId, setModuleId] = useState("")
  const [dbFlashcards, setDbFlashcards] = useState<FlashcardRecord[]>([])
  const [dbAnagrams, setDbAnagrams] = useState<AnagramRecord[]>([])

  useEffect(() => {
    let active = true
    async function loadBase() {
      try {
        const m = await listModules(supabase as any)
        if (!active) return
        setModules(m)
        if (m.length > 0) setModuleId(m[0].id)
      } catch {
      }
    }
    loadBase()
    return () => {
      active = false
    }
  }, [supabase])

  useEffect(() => {
    let active = true
    async function loadByDifficulty() {
      if (!moduleId) return
      try {
        const [f, a] = await Promise.all([
          listFlashcards(supabase as any, moduleId, difficulty),
          listAnagrams(supabase as any, moduleId, difficulty),
        ])
        if (!active) return
        setDbFlashcards(f)
        setDbAnagrams(a)
      } catch {
      }
    }
    loadByDifficulty()
    return () => {
      active = false
    }
  }, [supabase, moduleId, difficulty])

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-2 space-y-2">
        <h1 className="text-lg font-bold text-foreground">Practice Zone</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Pronunciation · Anagram Game</p>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-xs"
          >
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.year_level} - {m.name}
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-xs"
          >
            <option value="easy">easy</option>
            <option value="moderate">moderate</option>
            <option value="hard">hard</option>
          </select>
        </div>

        <div className="rounded-xl bg-teal-light px-3 py-2 text-[11px] text-primary font-medium">
          Loaded for <strong>{difficulty}</strong>: {dbFlashcards.length} flashcards · {dbAnagrams.length} anagrams
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 mb-3">
        <div className="flex gap-2 bg-muted rounded-xl p-1">
          {([
            { id: "pronunciation" as const, label: "Pronunciation" },
            { id: "anagram" as const, label: "Anagram Game" },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                tab === t.id ? "bg-white text-primary shadow-sm" : "text-muted-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "pronunciation" ? <PronunciationSection /> : <AnagramGame />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
