"use client"

import { useState } from "react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { motion, AnimatePresence } from "framer-motion"
import { Mail, Lock, Eye, EyeOff, Heart, Stethoscope, Brain, Activity, User } from "lucide-react"
import { Input } from "@/components/ui/input"
import { upsertSignupProfile } from "@/lib/supabase/queries/curriculum"
import type { AcademicYear } from "@/types/profile"

interface AuthScreenProps {
  onLogin: () => void
}

function mapAuthErrorMessage(error: unknown): string {
  const fallback = "Authentication failed. Please try again."
  const message = error instanceof Error ? error.message : fallback
  const normalized = message.toLowerCase()

  if (normalized.includes("email rate limit exceeded")) {
    return "Too many signup attempts in a short time. Please wait a few minutes before trying again, or use another email."
  }

  if (normalized.includes("rate limit")) {
    return "Too many requests right now. Please wait a moment and try again."
  }

  if (normalized.includes("user already registered")) {
    return "This email is already registered. Try Sign In instead."
  }

  if (normalized.includes("password should be at least")) {
    return "Password is too short. Please use a stronger password."
  }

  if (normalized.includes("invalid login credentials")) {
    return "Invalid email or password. Please check your credentials and try again."
  }

  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email address from your inbox before signing in."
  }

  return message
}

// Animated ECG line
function ECGLine() {
  return (
    <svg
      className="absolute bottom-0 left-0 right-0 opacity-20 w-full"
      viewBox="0 0 400 50"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <polyline
        points="0,25 40,25 55,8 65,42 75,8 90,25 130,25 145,12 155,38 165,12 180,25 220,25 235,14 245,36 255,14 270,25 310,25 325,10 335,40 345,10 360,25 400,25"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<"student" | "teacher">("student")
  const [studentIdNumber, setStudentIdNumber] = useState("")
  const [university, setUniversity] = useState("")
  const [faculty, setFaculty] = useState("")
  const [academicYear, setAcademicYear] = useState<AcademicYear>("1st year")
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErrorMessage("")
    setSuccessMessage("")

    try {
      const supabase = getSupabaseBrowserClient()

      if (mode === "signup") {
        const trimmedFullName = fullName.trim()
        if (!trimmedFullName) {
          throw new Error("Full name is required.")
        }

        if (role === "student") {
          if (!studentIdNumber.trim() || !university.trim() || !faculty.trim()) {
            throw new Error("Please complete all student profile fields.")
          }
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: trimmedFullName,
              role,
            },
          },
        })

        if (error) {
          throw error
        }

        const signedUserId = data.user?.id
        if (signedUserId) {
          await upsertSignupProfile(supabase, signedUserId, {
            full_name: trimmedFullName,
            role,
            student_id_number: role === "student" ? studentIdNumber.trim() : null,
            university: role === "student" ? university.trim() : null,
            faculty: role === "student" ? faculty.trim() : null,
            academic_year: role === "student" ? academicYear : null,
          })
        }

        setSuccessMessage(
          "Account created successfully. If email verification is enabled, check your inbox, then wait for admin validation before full access."
        )
        onLogin()
        return
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        throw error
      }

      onLogin()
    } catch (error: unknown) {
      setErrorMessage(mapAuthErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleSignIn(): Promise<void> {
    setLoading(true)
    setErrorMessage("")

    try {
      const supabase = getSupabaseBrowserClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        },
      })

      if (error) {
        throw error
      }
    } catch (error: unknown) {
      setErrorMessage(mapAuthErrorMessage(error))
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        {/* Hero card */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="teal-gradient rounded-3xl p-6 mb-5 relative overflow-hidden shadow-2xl"
        >
          <ECGLine />

          {/* Floating icons */}
          <div className="absolute top-4 right-8 w-8 h-8 opacity-15 animate-heartbeat" aria-hidden="true">
            <Heart className="w-full h-full text-white" />
          </div>
          <div className="absolute top-12 right-20 w-6 h-6 opacity-15 animate-float" aria-hidden="true">
            <Stethoscope className="w-full h-full text-white" />
          </div>
          <div
            className="absolute bottom-12 left-6 w-7 h-7 opacity-15 animate-float"
            style={{ animationDelay: "1s" }}
            aria-hidden="true"
          >
            <Brain className="w-full h-full text-white" />
          </div>
          <div className="absolute top-5 left-16 w-5 h-5 opacity-15 animate-pulse-medical" aria-hidden="true">
            <Activity className="w-full h-full text-white" />
          </div>

          <div className="relative z-10">
            {/* Logo */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shadow-inner">
                <Heart className="w-7 h-7 text-white fill-white animate-heartbeat" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">NabdEd</h1>
                <p className="text-white/65 text-sm">Your Medical AI Partner</p>
              </div>
            </div>

            {/* Tagline */}
            <div className="space-y-1 mb-4">
              <p className="text-white font-bold text-base leading-snug">Master Medical English</p>
              <p className="text-white/70 text-sm leading-relaxed">
                AI-powered terminology, pronunciation &amp; practice for Algerian medical students.
              </p>
            </div>

            {/* Feature pills */}
            <div className="flex flex-wrap gap-2">
              {["AI Tutor", "B2 Tracker", "Flashcards", "Anagram Games", "Triple Summary"].map((f) => (
                <span
                  key={f}
                  className="px-2.5 py-1 bg-white/20 text-white text-[11px] font-bold rounded-full"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Auth card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
          className="glass-card rounded-2xl p-6 shadow-lg"
        >
          {/* Mode toggle */}
          <div className="flex gap-2 bg-muted rounded-xl p-1 mb-5">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
                  mode === m
                    ? "bg-white text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m === "signin" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Full name + role (signup only) */}
            <AnimatePresence>
              {mode === "signup" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden space-y-3"
                >
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10 rounded-xl border-border bg-white/80"
                      required={mode === "signup"}
                      autoComplete="name"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">I am a</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRole("student")}
                        className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                          role === "student"
                            ? "border-primary bg-teal-light text-primary"
                            : "border-border bg-white text-muted-foreground"
                        }`}
                      >
                        Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole("teacher")}
                        className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                          role === "teacher"
                            ? "border-primary bg-teal-light text-primary"
                            : "border-border bg-white text-muted-foreground"
                        }`}
                      >
                        Teacher
                      </button>
                    </div>
                  </div>

                  {role === "student" && (
                    <div className="space-y-2">
                      <Input
                        type="text"
                        placeholder="Student ID Number"
                        value={studentIdNumber}
                        onChange={(e) => setStudentIdNumber(e.target.value)}
                        className="rounded-xl border-border bg-white/80"
                        required={mode === "signup" && role === "student"}
                      />
                      <Input
                        type="text"
                        placeholder="University"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        className="rounded-xl border-border bg-white/80"
                        required={mode === "signup" && role === "student"}
                      />
                      <Input
                        type="text"
                        placeholder="Faculty"
                        value={faculty}
                        onChange={(e) => setFaculty(e.target.value)}
                        className="rounded-xl border-border bg-white/80"
                        required={mode === "signup" && role === "student"}
                      />
                      <select
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
                        className="w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm"
                        required={mode === "signup" && role === "student"}
                      >
                        <option value="1st year">1st year</option>
                        <option value="2nd year">2nd year</option>
                        <option value="3rd year">3rd year</option>
                      </select>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email */}
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 rounded-xl border-border bg-white/80"
                required
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 rounded-xl border-border bg-white/80"
                required
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {errorMessage}
              </div>
            ) : null}

            {successMessage ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                {successMessage}
              </div>
            ) : null}

            {/* Submit */}
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={loading}
              className="w-full py-3.5 rounded-xl teal-gradient text-white font-bold text-sm shadow-md disabled:opacity-70 flex items-center justify-center gap-2 mt-1"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  {mode === "signin" ? "Signing in…" : "Creating account…"}
                </>
              ) : mode === "signin" ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </motion.button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground font-medium">or</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Google */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 rounded-xl border-2 border-border bg-white text-foreground font-bold text-sm flex items-center justify-center gap-2.5 hover:border-primary transition-colors disabled:opacity-70"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Sign In with Google
          </motion.button>

          {/* Demo access */}
          <button
            onClick={onLogin}
            type="button"
            className="w-full mt-3 text-xs text-primary font-bold hover:underline underline-offset-2 text-center py-1"
          >
            Continue as Demo Student →
          </button>
        </motion.div>
      </div>
    </div>
  )
}
