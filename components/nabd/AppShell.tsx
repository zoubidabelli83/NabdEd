"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { BookOpen, Gamepad2, Bot, Home, Heart, Dna, LogOut, GraduationCap } from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { getCurrentProfile } from "@/lib/supabase/queries/curriculum"
import HomeScreen from "./HomeScreen"
import TerminologyLab from "./TerminologyLab"
import MediaCenter from "./MediaCenter"
import PracticeZone from "./PracticeZone"
import AIAssistant from "./AIAssistant"
import SystemDecoder from "./SystemDecoder"

type TabId = "home" | "media" | "terminology" | "dictionary" | "practice" | "ai" | "teacher"

export default function AppShell() {
  const [activeTab, setActiveTab] = useState<TabId>("home")
  const [displayName, setDisplayName] = useState("Student")
  const [isTeacher, setIsTeacher] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadCurrentUser() {
      try {
        const supabase = getSupabaseBrowserClient()
        const { data, error } = await supabase.auth.getUser()

        if (!isMounted || error || !data.user) return

        const metadataName =
          typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name.trim()
            : ""
        const emailName = data.user.email?.split("@")[0]?.trim() ?? ""
        const resolvedName = metadataName || emailName || "Student"

        setDisplayName(resolvedName)

        const profile = await getCurrentProfile(supabase, data.user.id)
        setIsTeacher(profile?.role === "teacher")
      } catch {
        if (!isMounted) return
      }
    }

    loadCurrentUser()

    return () => {
      isMounted = false
    }
  }, [])

  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <HomeScreen onNavigate={setActiveTab} displayName={displayName} />
      case "terminology":
        return <TerminologyLab />
      case "dictionary":
        return <SystemDecoder />
      case "practice":
        return <PracticeZone />
      case "ai":
        return <AIAssistant />
      case "teacher":
        return (
          <div className="p-4">
            <a
              href="/teacher/workspace"
              className="block rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white"
            >
              Open Teacher Workspace
            </a>
          </div>
        )
    }
  }

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-background relative overflow-hidden shadow-2xl">
      {/* Top brand bar */}
      <header className="teal-gradient px-4 pt-10 pb-3 flex items-center gap-2 shrink-0 z-10">
        <div className="animate-heartbeat">
          <Heart className="w-5 h-5 text-white fill-white" />
        </div>
        <span className="text-white font-bold text-lg tracking-tight">NabdEd</span>
        <span className="text-white/60 text-sm font-normal ml-1">Medical English Lab</span>
        <button
          type="button"
          onClick={async () => {
            const supabase = getSupabaseBrowserClient()
            await supabase.auth.signOut()
          }}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          aria-label="Log out"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="h-full"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        className="bg-white border-t border-border shrink-0 z-20 shadow-[0_-4px_24px_rgba(0,128,128,0.08)]"
        aria-label="Main navigation"
      >
        <div className="flex">
          {([
            { id: "home", label: "Home", icon: Home },
            { id: "terminology", label: "Lab", icon: BookOpen },
            { id: "dictionary", label: "Decoder", icon: Dna },
            { id: "practice", label: "Practice", icon: Gamepad2 },
            { id: "ai", label: "Bot", icon: Bot },
            ...(isTeacher ? [{ id: "teacher", label: "Teacher", icon: GraduationCap }] : []),
          ] as Array<{ id: TabId; label: string; icon: typeof Home }>).map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 px-1 transition-all duration-200 relative ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
                aria-label={tab.label}
                aria-current={isActive ? "page" : undefined}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 400, damping: 35 }}
                  />
                )}
                <Icon
                  className={`w-5 h-5 transition-all duration-200 ${isActive ? "scale-110" : "scale-100"}`}
                  strokeWidth={isActive ? 2.5 : 1.8}
                />
                <span className={`text-[10px] leading-none ${isActive ? "font-bold" : "font-medium"}`}>
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
