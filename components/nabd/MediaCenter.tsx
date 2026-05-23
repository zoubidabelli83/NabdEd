"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Play, FileText, Mic, Clock, Globe, ChevronRight, X, Volume2 } from "lucide-react"
import { LIBRARY_ITEMS, type LibraryItem } from "@/lib/nabd-data"

type Filter = "All" | "Listening" | "Reading"
const LANG_TABS = ["EN", "FR", "AR"] as const
type Lang = (typeof LANG_TABS)[number]

function SummaryPanel({ item, onClose }: { item: LibraryItem; onClose: () => void }) {
  const [lang, setLang] = useState<Lang>("EN")

  const summary =
    lang === "EN" ? item.summary_en :
    lang === "FR" ? item.summary_fr :
    item.summary_ar

  function speakSummary() {
    if (typeof window !== "undefined" && "speechSynthesis" in window && summary) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(summary)
      utter.lang = lang === "FR" ? "fr-FR" : "en-US"
      utter.rate = 0.9
      window.speechSynthesis.speak(utter)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed inset-0 z-50 flex flex-col bg-background max-w-md mx-auto shadow-2xl"
    >
      {/* Header */}
      <div className="teal-gradient px-4 pt-12 pb-5 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-white/70 text-[10px] font-bold uppercase tracking-wider">
                {item.category}
              </span>
              <span className="text-white/40">·</span>
              <span className="text-white/70 text-[10px] font-bold uppercase tracking-wider">
                {item.media_type}
              </span>
              {item.duration && (
                <>
                  <span className="text-white/40">·</span>
                  <div className="flex items-center gap-1 text-white/70">
                    <Clock className="w-3 h-3" />
                    <span className="text-[10px]">{item.duration}</span>
                  </div>
                </>
              )}
            </div>
            <h2 className="text-white font-bold text-base leading-snug text-balance">{item.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* YouTube embed */}
        {item.media_type === "YouTube" && item.url.includes("embed") && (
          <div className="rounded-2xl overflow-hidden bg-black aspect-video shadow-md">
            <iframe
              src={item.url}
              title={item.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {/* Description */}
        <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>

        {/* Triple Summary */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground">AI Triple Summary</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-teal-light text-primary px-2 py-0.5 rounded-full font-bold">
                AI Generated
              </span>
              {summary && (
                <button
                  onClick={speakSummary}
                  className="w-7 h-7 rounded-full bg-teal-light text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-colors"
                  aria-label="Read summary aloud"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Language selector tabs */}
          <div className="flex gap-2 mb-3">
            {LANG_TABS.map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                  lang === l
                    ? "teal-gradient text-white shadow-sm"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {l === "EN" ? "English" : l === "FR" ? "Français" : "العربية"}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={lang}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
              className={`rounded-2xl p-4 bg-muted/60 border border-border text-sm text-foreground leading-relaxed ${
                lang === "AR" ? "text-right" : ""
              }`}
              dir={lang === "AR" ? "rtl" : "ltr"}
            >
              {summary ?? (
                <span className="text-muted-foreground italic">Summary not available for this language.</span>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

function MediaCard({ item, onSelect }: { item: LibraryItem; onSelect: () => void }) {
  const Icon =
    item.media_type === "YouTube" ? Play :
    item.media_type === "Podcast" ? Mic :
    FileText

  const isListening = item.category === "Listening"

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onSelect}
      className="glass-card rounded-2xl p-4 w-full text-left flex items-start gap-3 hover:shadow-md transition-shadow"
    >
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
          isListening ? "bg-teal-light text-primary" : "bg-orange-light text-orange"
        }`}
      >
        <Icon className="w-6 h-6" strokeWidth={1.8} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-sm text-foreground leading-snug text-balance pr-1">
            {item.title}
          </p>
          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
        </div>
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          <span
            className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
              isListening ? "bg-teal-light text-primary" : "bg-orange-light text-orange"
            }`}
          >
            {item.media_type}
          </span>
          {item.duration && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              {item.duration}
            </div>
          )}
          <span className="text-[10px] bg-teal-light/50 text-primary px-2 py-0.5 rounded-full font-semibold">
            Triple Summary
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-1.5 leading-snug line-clamp-2">
          {item.description}
        </p>
      </div>
    </motion.button>
  )
}

export default function MediaCenter() {
  const [filter, setFilter] = useState<Filter>("All")
  const [selected, setSelected] = useState<LibraryItem | null>(null)

  const items =
    filter === "All" ? LIBRARY_ITEMS : LIBRARY_ITEMS.filter((i) => i.category === filter)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-lg font-bold text-foreground">Media Center</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Videos · Podcasts · Articles with AI Triple Summaries
        </p>
      </div>

      {/* Filter Pills */}
      <div className="px-4 mb-3 flex gap-2">
        {(["All", "Listening", "Reading"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all duration-200 ${
              filter === f
                ? "teal-gradient text-white shadow-sm"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Item list */}
      <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-3">
        <p className="text-xs text-muted-foreground font-medium">
          {items.length} item{items.length !== 1 ? "s" : ""}
        </p>
        {items.map((item) => (
          <MediaCard key={item.id} item={item} onSelect={() => setSelected(item)} />
        ))}
        {items.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Play className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-semibold">No content in this category yet</p>
          </div>
        )}
      </div>

      {/* Detail panel overlay */}
      <AnimatePresence>
        {selected && (
          <SummaryPanel item={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}
