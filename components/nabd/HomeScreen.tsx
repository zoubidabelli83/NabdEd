"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Flame, Star, BookOpen, Play, Gamepad2, Bot, Trophy, TrendingUp, Zap, Dna } from "lucide-react"
import { MOCK_USER } from "@/lib/nabd-data"
import { getSupabaseClient } from "@/lib/supabaseClient"

interface HomeScreenProps {
  onNavigate: (tab: "home" | "terminology" | "dictionary" | "media" | "practice" | "ai") => void
  displayName: string
}

function B2GaugeChart({ progress }: { progress: number }) {
  const radius = 54
  const stroke = 10
  const normalizedRadius = radius - stroke / 2
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (progress / 100) * circumference

  return (
    <div className="relative flex items-center justify-center" style={{ width: radius * 2, height: radius * 2 }}>
      <svg
        width={radius * 2}
        height={radius * 2}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tealGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#006060" />
            <stop offset="100%" stopColor="#00b4b4" />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle
          stroke="oklch(0.88 0.04 185)"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        {/* Progress arc */}
        <motion.circle
          stroke="url(#tealGradient)"
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.4, ease: "easeOut", delay: 0.3 }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold text-primary leading-none">{progress}%</span>
        <span className="text-[10px] font-semibold text-muted-foreground mt-0.5 uppercase tracking-wide">B2</span>
      </div>
    </div>
  )
}

const QUICK_ACTIONS = [
  {
    label: "Terminology Lab",
    sub: "Dictionary & Morphology",
    icon: BookOpen,
    tab: "terminology" as const,
    colorBg: "bg-teal-light",
    colorText: "text-primary",
  },
  {
    label: "System Decoder",
    sub: "Prefix · Root · Suffix by system",
    icon: Dna,
    tab: "dictionary" as const,
    colorBg: "bg-orange-light",
    colorText: "text-orange",
  },
  {
    label: "Practice Zone",
    sub: "Games & Pronunciation",
    icon: Gamepad2,
    tab: "practice" as const,
    colorBg: "bg-teal-light",
    colorText: "text-primary",
  },
  {
    label: "NabdEd Bot",
    sub: "AI Medical Tutor",
    icon: Bot,
    tab: "ai" as const,
    colorBg: "bg-orange-light",
    colorText: "text-orange",
  },
]

const DAILY_FACTS = [
  {
    en: "The heart beats about 100,000 times per day, pumping around 7,500 litres of blood.",
    fr: "Le cœur bat environ 100 000 fois par jour, pompant environ 7 500 litres de sang.",
  },
  {
    en: "An adult has 206 bones in their skeleton, compared to around 300 at birth.",
    fr: "Un adulte possède 206 os dans son squelette, contre environ 300 à la naissance.",
  },
  {
    en: "The liver performs over 500 vital functions and can regenerate itself.",
    fr: "Le foie remplit plus de 500 fonctions vitales et peut se régénérer.",
  },
  {
    en: "The human brain contains roughly 86 billion neurons connected by trillions of synapses.",
    fr: "Le cerveau humain contient environ 86 milliards de neurones reliés par des billions de synapses.",
  },
]

export default function HomeScreen({ onNavigate, displayName }: HomeScreenProps) {
  const [animatedXP, setAnimatedXP] = useState(0)
  const [stats, setStats] = useState({
    xp_points: MOCK_USER.xp_points,
    current_streak: MOCK_USER.current_streak,
    b2_progress: MOCK_USER.b2_progress,
    words_learned: 0,
    games_played: 0,
    top_score: 0,
  })

  const factIndex = new Date().getDate() % DAILY_FACTS.length
  const fact = DAILY_FACTS[factIndex]

  useEffect(() => {
    const target = stats.xp_points
    let current = 0
    const step = Math.max(1, Math.ceil(target / 60))
    const timer = setInterval(() => {
      current = Math.min(current + step, target)
      setAnimatedXP(current)
      if (current >= target) clearInterval(timer)
    }, 18)
    return () => clearInterval(timer)
  }, [stats.xp_points])

  useEffect(() => {
    let active = true

    async function fetchDashboardStats() {
      try {
        const supabase = getSupabaseClient()
        const { data: userData } = await supabase.auth.getUser()
        const user = userData?.user

        if (!user || !active) return

        let xp_points = MOCK_USER.xp_points
        let current_streak = MOCK_USER.current_streak
        let b2_progress = MOCK_USER.b2_progress

        const { data: studentProfile } = await supabase
          .from("student_profiles")
          .select("xp_points, current_streak, b2_progress")
          .eq("id", user.id)
          .maybeSingle()

        if (studentProfile) {
          xp_points = Number(studentProfile.xp_points ?? xp_points)
          current_streak = Number(studentProfile.current_streak ?? current_streak)
          b2_progress = Number(studentProfile.b2_progress ?? b2_progress)
        } else {
          const { data: profile } = await supabase
            .from("profiles")
            .select("xp_points, current_streak, b2_progress")
            .eq("id", user.id)
            .maybeSingle()

          if (profile) {
            xp_points = Number(profile.xp_points ?? xp_points)
            current_streak = Number(profile.current_streak ?? current_streak)
            b2_progress = Number(profile.b2_progress ?? b2_progress)
          }
        }

        const { data: scores } = await supabase
          .from("game_scores")
          .select("score")
          .eq("student_id", user.id)

        const games_played = scores?.length ?? 0
        const top_score = scores?.reduce((max, row) => Math.max(max, Number(row.score ?? 0)), 0) ?? 0

        let words_learned = 0
        const { count: progressCount } = await supabase
          .from("student_progress")
          .select("*", { count: "exact", head: true })
          .eq("student_id", user.id)

        if (typeof progressCount === "number") {
          words_learned = progressCount
        } else {
          const { count: flashcardsProgressCount } = await supabase
            .from("flashcards_progress")
            .select("*", { count: "exact", head: true })
            .eq("student_id", user.id)

          words_learned = typeof flashcardsProgressCount === "number" ? flashcardsProgressCount : 0
        }

        if (!active) return
        setStats({
          xp_points,
          current_streak,
          b2_progress: Math.max(0, Math.min(100, b2_progress)),
          words_learned,
          games_played,
          top_score,
        })
      } catch {
      }
    }

    fetchDashboardStats()

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="px-4 pb-8 pt-4 space-y-5">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex items-start justify-between"
      >
        <div>
          <p className="text-sm text-muted-foreground font-medium">Welcome back,</p>
          <h1 className="text-xl font-bold text-foreground text-balance">{displayName}</h1>
        </div>
        <div className="flex items-center gap-1.5 bg-orange-light text-orange px-3 py-1.5 rounded-full">
          <Flame className="w-4 h-4 fill-orange" />
          <span className="text-sm font-bold">{stats.current_streak} day streak</span>
        </div>
      </motion.div>

      {/* B2 Progress Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="glass-card rounded-2xl p-5 flex items-center gap-5"
      >
        <B2GaugeChart progress={stats.b2_progress} />
        <div className="flex-1 space-y-3 min-w-0">
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">B2 English Journey</p>
            <p className="text-sm text-foreground font-medium leading-snug mt-0.5">
              Ministry requirement: B2 proficiency
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-teal-light text-primary px-2.5 py-1 rounded-full">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="text-xs font-bold">{animatedXP.toLocaleString()} XP</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="text-xs">+120 this week</span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-semibold text-muted-foreground uppercase">
              <span>B1</span>
              <span>B2</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full teal-gradient"
                initial={{ width: 0 }}
                animate={{ width: `${stats.b2_progress}%` }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.4 }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Words Learned", value: stats.words_learned.toString(), icon: BookOpen, colorText: "text-primary" },
          { label: "Games Played", value: stats.games_played.toString(), icon: Gamepad2, colorText: "text-orange" },
          { label: "Top Score", value: stats.top_score.toString(), icon: Trophy, colorText: "text-primary" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.06 }}
            className="glass-card rounded-xl p-3 flex flex-col items-center gap-1.5"
          >
            <stat.icon className={`w-5 h-5 ${stat.colorText}`} strokeWidth={1.8} />
            <span className="text-lg font-bold text-foreground leading-none">{stat.value}</span>
            <span className="text-[10px] text-muted-foreground text-center leading-tight">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Daily Fact Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-2xl p-4 teal-gradient relative overflow-hidden"
        role="complementary"
        aria-label="Daily medical fact"
      >
        <div className="absolute top-0 right-0 w-28 h-28 bg-white/5 rounded-full -translate-y-10 translate-x-10" />
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/5 rounded-full translate-y-8 -translate-x-6" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-orange" />
            <span className="text-white/80 text-xs font-bold uppercase tracking-wider">Daily Medical Fact</span>
          </div>
          <p className="text-white font-semibold text-sm leading-relaxed">{fact.en}</p>
          <p className="text-white/65 text-xs mt-1.5 leading-relaxed italic">{fact.fr}</p>
        </div>
      </motion.div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          Quick Access
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {QUICK_ACTIONS.map((action, i) => {
            const Icon = action.icon
            return (
              <motion.button
                key={action.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.07 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onNavigate(action.tab)}
                className="glass-card rounded-xl p-4 text-left flex flex-col gap-2.5 hover:shadow-md transition-shadow active:shadow-sm"
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${action.colorBg} ${action.colorText}`}>
                  <Icon className="w-5 h-5" strokeWidth={1.8} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground leading-tight">{action.label}</p>
                  <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">{action.sub}</p>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
