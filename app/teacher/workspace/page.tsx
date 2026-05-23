"use client"

import { useEffect, useMemo, useState } from "react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import {
  createAnagram,
  createBriefExam,
  createFlashcard,
  deleteAnagram,
  deleteBriefExam,
  deleteFlashcard,
  listAnagrams,
  listBriefExams,
  listFlashcards,
  listModules,
  updateAnagram,
  updateBriefExam,
  updateFlashcard,
} from "@/lib/supabase/queries/curriculum"
import type {
  AnagramRecord,
  BriefExamRecord,
  Difficulty,
  FlashcardRecord,
  ModuleRecord,
} from "@/types/profile"

type ContentTab = "flashcards" | "anagrams" | "exams"

export default function TeacherWorkspacePage() {
  const supabase = useMemo(() => getSupabaseBrowserClient(), [])

  const [modules, setModules] = useState<ModuleRecord[]>([])
  const [loadingModules, setLoadingModules] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  const [tab, setTab] = useState<ContentTab>("flashcards")
  const [moduleId, setModuleId] = useState("")
  const [difficulty, setDifficulty] = useState<Difficulty>("easy")

  const [flashcards, setFlashcards] = useState<FlashcardRecord[]>([])
  const [anagrams, setAnagrams] = useState<AnagramRecord[]>([])
  const [exams, setExams] = useState<BriefExamRecord[]>([])

  const [editingFlashcardId, setEditingFlashcardId] = useState<string | null>(null)
  const [editingAnagramId, setEditingAnagramId] = useState<string | null>(null)
  const [editingExamId, setEditingExamId] = useState<string | null>(null)

  const [frontText, setFrontText] = useState("")
  const [backText, setBackText] = useState("")

  const [scrambledWord, setScrambledWord] = useState("")
  const [correctWord, setCorrectWord] = useState("")
  const [hint, setHint] = useState("")

  const [examTitle, setExamTitle] = useState("")
  const [questionsJson, setQuestionsJson] = useState("[]")

  const [submitting, setSubmitting] = useState(false)
  const [loadingItems, setLoadingItems] = useState(false)

  useEffect(() => {
    async function loadModules() {
      setLoadingModules(true)
      setErrorMessage("")
      try {
        const data = await listModules(supabase)
        setModules(data)
        if (data.length > 0) {
          setModuleId(data[0].id)
        }
      } catch (error: unknown) {
        setErrorMessage(error instanceof Error ? error.message : "Failed to load modules.")
      } finally {
        setLoadingModules(false)
      }
    }

    loadModules()
  }, [supabase])

  useEffect(() => {
    async function loadItems() {
      if (!moduleId) return
      setLoadingItems(true)
      setErrorMessage("")
      try {
        const [f, a, e] = await Promise.all([
          listFlashcards(supabase, moduleId, difficulty),
          listAnagrams(supabase, moduleId, difficulty),
          listBriefExams(supabase, moduleId),
        ])
        setFlashcards(f)
        setAnagrams(a)
        setExams(e)
      } catch (error: unknown) {
        setErrorMessage(error instanceof Error ? error.message : "Failed to load content.")
      } finally {
        setLoadingItems(false)
      }
    }

    loadItems()
  }, [supabase, moduleId, difficulty])

  async function getCurrentUserId(): Promise<string> {
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user?.id) throw new Error("Unable to identify current user.")
    return data.user.id
  }

  function clearNotice() {
    setErrorMessage("")
    setSuccessMessage("")
  }

  async function onCreateFlashcard() {
    if (!moduleId || !frontText.trim() || !backText.trim()) {
      setErrorMessage("Please complete flashcard fields.")
      return
    }
    setSubmitting(true)
    clearNotice()
    try {
      const userId = await getCurrentUserId()
      await createFlashcard(supabase, {
        module_id: moduleId,
        difficulty,
        front_text: frontText.trim(),
        back_text: backText.trim(),
        created_by: userId,
      })
      setFrontText("")
      setBackText("")
      setSuccessMessage("Flashcard created.")
      setFlashcards(await listFlashcards(supabase, moduleId, difficulty))
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create flashcard.")
    } finally {
      setSubmitting(false)
    }
  }

  async function onCreateAnagram() {
    if (!moduleId || !scrambledWord.trim() || !correctWord.trim()) {
      setErrorMessage("Please complete anagram fields.")
      return
    }
    setSubmitting(true)
    clearNotice()
    try {
      const userId = await getCurrentUserId()
      await createAnagram(supabase, {
        module_id: moduleId,
        difficulty,
        scrambled_word: scrambledWord.trim(),
        correct_word: correctWord.trim(),
        hint: hint.trim(),
        created_by: userId,
      })
      setScrambledWord("")
      setCorrectWord("")
      setHint("")
      setSuccessMessage("Anagram created.")
      setAnagrams(await listAnagrams(supabase, moduleId, difficulty))
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create anagram.")
    } finally {
      setSubmitting(false)
    }
  }

  async function onCreateExam() {
    if (!moduleId || !examTitle.trim()) {
      setErrorMessage("Please provide exam title and module.")
      return
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(questionsJson)
    } catch {
      setErrorMessage("Questions JSON is invalid.")
      return
    }

    setSubmitting(true)
    clearNotice()
    try {
      const userId = await getCurrentUserId()
      await createBriefExam(supabase, {
        module_id: moduleId,
        title: examTitle.trim(),
        questions_json: parsed,
        created_by: userId,
      })
      setExamTitle("")
      setQuestionsJson("[]")
      setSuccessMessage("Brief exam created.")
      setExams(await listBriefExams(supabase, moduleId))
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create exam.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="glass-card rounded-2xl p-5">
          <h1 className="text-xl font-bold text-primary">Teacher Workspace</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Add, update, and delete flashcards, anagrams, and brief exams by difficulty level.
          </p>
        </div>

        {errorMessage ? <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{errorMessage}</div> : null}
        {successMessage ? <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{successMessage}</div> : null}

        <div className="glass-card rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">Module</label>
              <select value={moduleId} onChange={(e) => setModuleId(e.target.value)} className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm" disabled={loadingModules}>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>{m.year_level} - {m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm">
                <option value="easy">easy</option>
                <option value="moderate">moderate</option>
                <option value="hard">hard</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 rounded-xl bg-muted p-1">
            <button type="button" onClick={() => setTab("flashcards")} className={`flex-1 rounded-lg py-2 text-sm font-semibold ${tab === "flashcards" ? "bg-white text-primary" : "text-muted-foreground"}`}>Flashcards</button>
            <button type="button" onClick={() => setTab("anagrams")} className={`flex-1 rounded-lg py-2 text-sm font-semibold ${tab === "anagrams" ? "bg-white text-primary" : "text-muted-foreground"}`}>Anagrams</button>
            <button type="button" onClick={() => setTab("exams")} className={`flex-1 rounded-lg py-2 text-sm font-semibold ${tab === "exams" ? "bg-white text-primary" : "text-muted-foreground"}`}>Brief Exams</button>
          </div>

          {tab === "flashcards" && (
            <div className="space-y-3">
              <div className="space-y-2">
                <input value={frontText} onChange={(e) => setFrontText(e.target.value)} placeholder="Front text" className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm" />
                <textarea value={backText} onChange={(e) => setBackText(e.target.value)} placeholder="Back text" className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm min-h-[90px]" />
                <button type="button" onClick={onCreateFlashcard} disabled={submitting} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-70">{submitting ? "Saving..." : "Add Flashcard"}</button>
              </div>

              <div className="space-y-2">
                {loadingItems ? <p className="text-sm text-muted-foreground">Loading flashcards...</p> : null}
                {flashcards.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border p-3 space-y-2">
                    {editingFlashcardId === item.id ? (
                      <>
                        <input defaultValue={item.front_text} id={`f-front-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm" />
                        <textarea defaultValue={item.back_text} id={`f-back-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm min-h-[70px]" />
                        <div className="flex gap-2">
                          <button
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                            onClick={async () => {
                              const front = (document.getElementById(`f-front-${item.id}`) as HTMLInputElement)?.value ?? ""
                              const back = (document.getElementById(`f-back-${item.id}`) as HTMLTextAreaElement)?.value ?? ""
                              await updateFlashcard(supabase, item.id, { difficulty, front_text: front.trim(), back_text: back.trim() })
                              setEditingFlashcardId(null)
                              setFlashcards(await listFlashcards(supabase, moduleId, difficulty))
                              setSuccessMessage("Flashcard updated.")
                            }}
                          >
                            Save
                          </button>
                          <button className="rounded-lg border border-border px-3 py-1.5 text-xs" onClick={() => setEditingFlashcardId(null)}>Cancel</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold">{item.front_text}</p>
                        <p className="text-xs text-muted-foreground">{item.back_text}</p>
                        <div className="flex gap-2">
                          <button className="rounded-lg border border-border px-2 py-1 text-xs" onClick={() => setEditingFlashcardId(item.id)}>Edit</button>
                          <button
                            className="rounded-lg border border-destructive/40 px-2 py-1 text-xs text-destructive"
                            onClick={async () => {
                              await deleteFlashcard(supabase, item.id)
                              setFlashcards(await listFlashcards(supabase, moduleId, difficulty))
                              setSuccessMessage("Flashcard deleted.")
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "anagrams" && (
            <div className="space-y-3">
              <div className="space-y-2">
                <input value={scrambledWord} onChange={(e) => setScrambledWord(e.target.value)} placeholder="Scrambled word" className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm" />
                <input value={correctWord} onChange={(e) => setCorrectWord(e.target.value)} placeholder="Correct word" className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm" />
                <input value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Hint" className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm" />
                <button type="button" onClick={onCreateAnagram} disabled={submitting} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-70">{submitting ? "Saving..." : "Add Anagram"}</button>
              </div>

              <div className="space-y-2">
                {anagrams.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border p-3 space-y-2">
                    {editingAnagramId === item.id ? (
                      <>
                        <input defaultValue={item.scrambled_word} id={`a-s-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm" />
                        <input defaultValue={item.correct_word} id={`a-c-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm" />
                        <input defaultValue={item.hint} id={`a-h-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm" />
                        <div className="flex gap-2">
                          <button
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                            onClick={async () => {
                              const s = (document.getElementById(`a-s-${item.id}`) as HTMLInputElement)?.value ?? ""
                              const c = (document.getElementById(`a-c-${item.id}`) as HTMLInputElement)?.value ?? ""
                              const h = (document.getElementById(`a-h-${item.id}`) as HTMLInputElement)?.value ?? ""
                              await updateAnagram(supabase, item.id, { difficulty, scrambled_word: s.trim(), correct_word: c.trim(), hint: h.trim() })
                              setEditingAnagramId(null)
                              setAnagrams(await listAnagrams(supabase, moduleId, difficulty))
                              setSuccessMessage("Anagram updated.")
                            }}
                          >
                            Save
                          </button>
                          <button className="rounded-lg border border-border px-3 py-1.5 text-xs" onClick={() => setEditingAnagramId(null)}>Cancel</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-sm"><strong>{item.scrambled_word}</strong> → {item.correct_word}</p>
                        <p className="text-xs text-muted-foreground">{item.hint}</p>
                        <div className="flex gap-2">
                          <button className="rounded-lg border border-border px-2 py-1 text-xs" onClick={() => setEditingAnagramId(item.id)}>Edit</button>
                          <button
                            className="rounded-lg border border-destructive/40 px-2 py-1 text-xs text-destructive"
                            onClick={async () => {
                              await deleteAnagram(supabase, item.id)
                              setAnagrams(await listAnagrams(supabase, moduleId, difficulty))
                              setSuccessMessage("Anagram deleted.")
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "exams" && (
            <div className="space-y-3">
              <div className="space-y-2">
                <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} placeholder="Exam title" className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm" />
                <textarea value={questionsJson} onChange={(e) => setQuestionsJson(e.target.value)} placeholder='Questions JSON (e.g. [{"question":"...","choices":["a","b"],"answer":"a"}])' className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm min-h-[140px]" />
                <button type="button" onClick={onCreateExam} disabled={submitting} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-70">{submitting ? "Saving..." : "Add Brief Exam"}</button>
              </div>

              <div className="space-y-2">
                {exams.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border p-3 space-y-2">
                    {editingExamId === item.id ? (
                      <>
                        <input defaultValue={item.title} id={`e-t-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm" />
                        <textarea defaultValue={JSON.stringify(item.questions_json, null, 2)} id={`e-q-${item.id}`} className="w-full rounded-lg border border-border px-2 py-1 text-sm min-h-[90px]" />
                        <div className="flex gap-2">
                          <button
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                            onClick={async () => {
                              const t = (document.getElementById(`e-t-${item.id}`) as HTMLInputElement)?.value ?? ""
                              const qRaw = (document.getElementById(`e-q-${item.id}`) as HTMLTextAreaElement)?.value ?? "[]"
                              let qParsed: unknown
                              try {
                                qParsed = JSON.parse(qRaw)
                              } catch {
                                setErrorMessage("Invalid exam questions JSON.")
                                return
                              }
                              await updateBriefExam(supabase, item.id, { title: t.trim(), questions_json: qParsed })
                              setEditingExamId(null)
                              setExams(await listBriefExams(supabase, moduleId))
                              setSuccessMessage("Brief exam updated.")
                            }}
                          >
                            Save
                          </button>
                          <button className="rounded-lg border border-border px-3 py-1.5 text-xs" onClick={() => setEditingExamId(null)}>Cancel</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="text-xs text-muted-foreground">Questions JSON attached</p>
                        <div className="flex gap-2">
                          <button className="rounded-lg border border-border px-2 py-1 text-xs" onClick={() => setEditingExamId(item.id)}>Edit</button>
                          <button
                            className="rounded-lg border border-destructive/40 px-2 py-1 text-xs text-destructive"
                            onClick={async () => {
                              await deleteBriefExam(supabase, item.id)
                              setExams(await listBriefExams(supabase, moduleId))
                              setSuccessMessage("Brief exam deleted.")
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
