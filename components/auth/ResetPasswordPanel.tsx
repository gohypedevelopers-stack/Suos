"use client"

import Link from "next/link"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"

export function ResetPasswordPanel({ token }: { token: string | null }) {
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [isPending, setIsPending] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.")
      return
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.")
      return
    }

    setIsPending(true)
    try {
      const result = await authClient.resetPassword({
        newPassword: password,
        token,
      })
      if (result.error) {
        toast.error(result.error.message || "This reset link is invalid or expired.")
        setIsPending(false)
        return
      }
      setDone(true)
    } catch {
      toast.error("Could not reset password. Please request a new link.")
      setIsPending(false)
    }
  }

  if (!token) {
    return (
      <div className="w-full space-y-5 text-black">
        <h1 className="type-title text-black">Invalid reset link</h1>
        <p className="text-[13px] leading-[1.6] text-black/65">
          This password reset link is missing or has expired. Please request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="flex h-12 w-full items-center justify-center bg-black px-5 text-[13px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-85"
        >
          Request new link
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full text-black">
      <h1 className="type-title text-black">Reset password</h1>
      <p className="mt-3 max-w-sm text-left text-[12px] uppercase leading-[1.6] tracking-normal text-black/70">
        Choose a new password for your SUOS account.
      </p>

      {done ? (
        <div className="mt-6 space-y-5">
          <p role="status" className="border border-black/20 p-4 text-[13px] leading-[1.5] text-black">
            Your password has been updated. You can now sign in with your new password.
          </p>
          <Link
            href="/login"
            className="flex h-12 w-full items-center justify-center bg-black px-5 text-[13px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-85"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <fieldset disabled={isPending} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-[13px] font-normal uppercase leading-none tracking-[0.04em] text-black">
                New password
              </span>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8+ CHARACTERS"
                className="auth-form-input h-12 w-full border border-black bg-white px-4 text-[16px] sm:text-[13px] font-normal placeholder:uppercase tracking-[0.02em] text-black outline-none placeholder:text-black/40 focus:ring-1 focus:ring-black"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-[13px] font-normal uppercase leading-none tracking-[0.04em] text-black">
                Confirm password
              </span>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="REPEAT PASSWORD"
                className="auth-form-input h-12 w-full border border-black bg-white px-4 text-[16px] sm:text-[13px] font-normal placeholder:uppercase tracking-[0.02em] text-black outline-none placeholder:text-black/40 focus:ring-1 focus:ring-black"
              />
            </label>

            <button
              type="submit"
              className="h-12 w-full cursor-pointer bg-black px-5 text-[13px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-85 disabled:cursor-wait disabled:opacity-50"
            >
              {isPending ? "Updating…" : "Update password"}
            </button>
          </fieldset>
        </form>
      )}
    </div>
  )
}
