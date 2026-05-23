"use client"

import { useEffect, useMemo, useState } from "react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { listPendingProfiles, validateProfile } from "@/lib/supabase/queries/curriculum"
import type { ProfileRecord } from "@/types/profile"

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [pendingUsers, setPendingUsers] = useState<ProfileRecord[]>([])
  const [processingId, setProcessingId] = useState<string | null>(null)

  const supabase = useMemo(() => getSupabaseBrowserClient(), [])

  async function loadPendingUsers() {
    setLoading(true)
    setErrorMessage("")
    try {
      const users = await listPendingProfiles(supabase)
      setPendingUsers(users)
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load pending users."
      setErrorMessage(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPendingUsers()
  }, [])

  async function onValidate(userId: string) {
    setProcessingId(userId)
    setErrorMessage("")
    try {
      await validateProfile(supabase, userId)
      setPendingUsers((prev) => prev.filter((u) => u.id !== userId))
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Validation failed."
      setErrorMessage(message)
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="glass-card rounded-2xl p-5">
          <h1 className="text-xl font-bold text-primary">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Validate pending student and teacher accounts.
          </p>
        </div>

        {errorMessage ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errorMessage}
          </div>
        ) : null}

        <div className="glass-card rounded-2xl p-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading pending users…</p>
          ) : pendingUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending users.</p>
          ) : (
            <div className="space-y-3">
              {pendingUsers.map((user) => (
                <div key={user.id} className="rounded-xl border border-border bg-white p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">{user.full_name ?? "Unnamed user"}</p>
                      <p className="text-xs text-muted-foreground">Role: {user.role}</p>
                      {user.role === "student" ? (
                        <div className="text-xs text-muted-foreground space-y-0.5">
                          <p>Student ID: {user.student_id_number ?? "—"}</p>
                          <p>University: {user.university ?? "—"}</p>
                          <p>Faculty: {user.faculty ?? "—"}</p>
                          <p>Academic Year: {user.academic_year ?? "—"}</p>
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={processingId === user.id}
                      onClick={() => onValidate(user.id)}
                      className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-70"
                    >
                      {processingId === user.id ? "Validating…" : "Validate User"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
