"use client"

import { useEffect, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import AuthScreen from "@/components/nabd/AuthScreen"
import AppShell from "@/components/nabd/AppShell"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { getCurrentProfile } from "@/lib/supabase/queries/curriculum"
import type { ProfileRecord } from "@/types/profile"

function PendingApprovalScreen() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="glass-card rounded-2xl px-6 py-6 max-w-md text-center space-y-3">
        <h1 className="text-lg font-bold text-primary">Account Pending Validation</h1>
        <p className="text-sm text-muted-foreground">
          Your account has been created successfully. An administrator must validate your profile before full access.
        </p>
        <p className="text-xs text-muted-foreground">
          You can log out and check back shortly.
        </p>
      </div>
    </div>
  )
}

export default function NabdEdPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<ProfileRecord | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    let isMounted = true
    const supabase = getSupabaseBrowserClient()

    async function loadProfile(nextSession: Session | null) {
      if (!isMounted) return

      if (!nextSession?.user?.id) {
        setProfile(null)
        return
      }

      try {
        const nextProfile = await getCurrentProfile(supabase, nextSession.user.id)
        if (!isMounted) return
        setProfile(nextProfile)
      } catch {
        if (!isMounted) return
        setProfile(null)
      }
    }

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!isMounted) return
        const nextSession = data.session ?? null
        setSession(nextSession)
        await loadProfile(nextSession)
        if (!isMounted) return
        setCheckingSession(false)
      })
      .catch(() => {
        if (!isMounted) return
        setSession(null)
        setProfile(null)
        setCheckingSession(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)
      await loadProfile(nextSession)
      if (!isMounted) return
      setCheckingSession(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="glass-card rounded-2xl px-6 py-5 text-sm font-semibold">Checking session…</div>
      </div>
    )
  }

  if (!session) {
    return <AuthScreen onLogin={() => undefined} />
  }

  if (!profile || !profile.is_validated) {
    return <PendingApprovalScreen />
  }

  return <AppShell />
}
