"use client"

import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Send, Bot, User, Loader2, Sparkles, RotateCcw, Volume2, ChevronDown, ChevronUp } from "lucide-react"
import { Input } from "@/components/ui/input"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

const DEFAULT_SYSTEM_PROMPT = `You are NabdEd Bot, a friendly and expert medical English tutor designed for Algerian medical students.

Your rules:
1. If a user asks about an organ or body system, explain it in simple English, give the French name, and provide a 3-step terminology breakdown (Prefix | Root | Suffix).
2. Always structure responses clearly with sections when helpful.
3. Use English as the primary language, but include French translations for key medical terms.
4. Keep explanations concise yet comprehensive — B1/B2 English level.
5. When explaining a medical term, always show: Prefix | Root | Suffix breakdown.
6. End each response with a "Did You Know?" fact related to the topic.
7. Be encouraging and supportive — students are learning both medicine and English simultaneously.`

const QUICK_PROMPTS = [
  "Explain the heart in simple English",
  "What does 'cardio-' mean as a prefix?",
  "Explain the kidney and its French name",
  "Difference between arteries and veins?",
  "Break down the term 'hepatitis'",
  "Explain the nervous system in 3 steps",
  "What is 'brady-' vs 'tachy-'?",
]

const WELCOME_MESSAGE = `Hello! I am NabdEd Bot, your personal Medical English tutor.

Ask me about any organ, medical term, or concept. I will:
- Explain it in simple English
- Give you the French name
- Break down the terminology (Prefix | Root | Suffix)
- Share an interesting medical fact

Try one of the quick prompts below, or type your own question!`

async function callNabdEdAI(
  messages: { role: string; content: string }[],
  systemPrompt: string
): Promise<string> {
  const response = await fetch("/api/ai-assistant", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      systemPrompt,
      messages,
    }),
  })

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  const data = (await response.json()) as { content?: string }

  const rawContent = data.content ?? "";
  const trimmed = rawContent.trim();

  if (!trimmed) {
    return "I could not generate a response. Please try again.";
  }

  // If backend accidentally returns dictionary JSON, convert it to readable tutor text.
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, any>;
      const maybeEnName = parsed?.en?.name ?? parsed?.term;
      const maybeDef = parsed?.en?.definition;
      if (typeof maybeEnName === "string" && typeof maybeDef === "string") {
        return `Term: ${maybeEnName}\n\nDefinition: ${maybeDef}\n\nDid You Know?\nMedical vocabulary often comes from Greek and Latin roots.`;
      }
    } catch {
      // Keep raw string if parsing fails.
    }
  }

  return trimmed;
}

function MessageBubble({ message }: { message: Message }) {
  const isAssistant = message.role === "assistant"

  function speakMessage() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(message.content)
      utter.lang = "en-US"
      utter.rate = 0.9
      window.speechSynthesis.speak(utter)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={`flex gap-2.5 ${isAssistant ? "items-start" : "items-start flex-row-reverse"}`}
    >
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white mt-0.5 ${
          isAssistant ? "teal-gradient" : "bg-orange"
        }`}
        aria-hidden="true"
      >
        {isAssistant ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
      </div>

      {/* Bubble */}
      <div className="max-w-[78%]">
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
            isAssistant
              ? "bg-white border border-border text-foreground rounded-tl-sm shadow-sm"
              : "teal-gradient text-white rounded-tr-sm"
          }`}
        >
          {message.content}
        </div>
        <div
          className={`flex items-center gap-2 mt-1 ${
            isAssistant ? "justify-start" : "justify-end"
          }`}
        >
          <span className="text-[10px] text-muted-foreground">
            {message.timestamp.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {isAssistant && (
            <button
              onClick={speakMessage}
              className="text-muted-foreground hover:text-primary transition-colors"
              aria-label="Read message aloud"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: WELCOME_MESSAGE,
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [showSystemPrompt, setShowSystemPrompt] = useState(false)
  const [systemPromptText, setSystemPromptText] = useState(DEFAULT_SYSTEM_PROMPT)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return

    setError(null)

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setLoading(true)
    inputRef.current?.focus()

    try {
      const history = [...messages, userMsg]
        .filter((m) => m.id !== "welcome")
        .map((m) => ({ role: m.role, content: m.content }))
        .slice(-12) // keep last 12 messages for context

      const responseText = await callNabdEdAI(history, systemPromptText)

      const botMsg: Message = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: responseText,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, botMsg])
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Unknown error"
      setError(`Connection failed: ${errMsg}`)
      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content:
          "Sorry, I encountered an error connecting to the AI service. Please check your internet connection and try again.",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setLoading(false)
    }
  }

  function clearChat() {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: "Chat cleared! Ask me a new medical question.",
        timestamp: new Date(),
      },
    ])
    setError(null)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
            <div className="animate-pulse-medical">
              <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>
            NabdEd Bot
          </h1>
          <p className="text-xs text-muted-foreground">AI Medical English Tutor</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSystemPrompt((s) => !s)}
            className="flex items-center gap-1 text-xs text-primary font-bold px-2.5 py-1.5 bg-teal-light rounded-lg"
            aria-expanded={showSystemPrompt}
          >
            Prompt
            {showSystemPrompt ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
          <button
            onClick={clearChat}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
            aria-label="Clear chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* System Prompt Editor */}
      <AnimatePresence>
        {showSystemPrompt && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden shrink-0"
          >
            <div className="mx-4 mb-3 p-3.5 bg-muted rounded-xl border border-border">
              <p className="text-xs font-bold text-primary mb-2 uppercase tracking-wide">
                System Prompt — Customize NabdEd Bot behavior
              </p>
              <textarea
                value={systemPromptText}
                onChange={(e) => setSystemPromptText(e.target.value)}
                rows={5}
                className="w-full text-xs text-foreground bg-transparent resize-none outline-none leading-relaxed font-mono"
                aria-label="System prompt editor"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Prompts */}
      <div className="px-4 mb-2 shrink-0">
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          style={{ scrollbarWidth: "none" }}
          role="list"
          aria-label="Quick question suggestions"
        >
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => sendMessage(prompt)}
              disabled={loading}
              role="listitem"
              className="shrink-0 px-3 py-1.5 bg-teal-light text-primary rounded-full text-xs font-semibold hover:bg-primary hover:text-white transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-4 mb-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl"
          >
            <p className="text-xs text-red-600 font-medium">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto px-4 py-2 space-y-4"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {/* Loading indicator */}
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-2.5 items-start"
            aria-label="NabdEd Bot is thinking"
          >
            <div className="w-8 h-8 rounded-full teal-gradient flex items-center justify-center text-white shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-border rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 shadow-sm">
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
              <span className="text-sm text-muted-foreground">Thinking…</span>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className="px-4 py-3 bg-white border-t border-border shrink-0">
        <div className="flex gap-2 items-center">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about any medical term or organ…"
            className="flex-1 rounded-xl bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary text-sm"
            disabled={loading}
            aria-label="Chat input"
          />
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              input.trim() && !loading
                ? "teal-gradient text-white shadow-sm"
                : "bg-muted text-muted-foreground"
            }`}
            aria-label="Send message"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
