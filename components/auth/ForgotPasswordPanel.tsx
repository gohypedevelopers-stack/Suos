"use client"

import Link from "next/link"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"

export function ForgotPasswordPanel() {
  const [email, setEmail] = useState("")
  const [isPending, setIsPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = email.trim().toLowerCase()
    if (!normalized) return

    setIsPending(true)
    try {
      const result = await authClient.requestPasswordReset({
        email: normalized,
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (result.error) {
        toast.error(result.error.message || "Could not send reset link. Please try again.")
        setIsPending(false)
        return
      }
      setSent(true)
    } catch {
      toast.error("Could not send reset link. Please try again.")
      setIsPending(false)
    }
  }

  return (
    <div className="w-full text-black">
      <div>
        <h1 className="type-title text-black">Forgot password</h1>
        <p className="mt-3 max-w-sm text-left text-[12px] uppercase leading-[1.6] tracking-normal text-black/70">
          Enter your email address and we will send you a link to reset your password.
        </p>
      </div>

      {sent ? (
        <div className="mt-6 space-y-5">
          <p role="status" className="border border-black/20 p-4 text-[13px] leading-[1.5] text-black">
            If an account exists for <strong>{email.trim().toLowerCase()}</strong>, we have sent a password reset link. Please check your inbox and spam folder.
          </p>
          <Link
            href="/login"
            className="flex h-12 w-full items-center justify-center bg-black px-5 text-[13px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-85"
          >
            Back to login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <fieldset disabled={isPending} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-[13px] font-normal uppercase leading-none tracking-[0.04em] text-black">
                Email address
              </span>
              <input
                id="forgot-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="YOU@EXAMPLE.COM"
                className="auth-form-input h-12 w-full border border-black bg-white px-4 text-[16px] sm:text-[13px] font-normal placeholder:uppercase tracking-[0.02em] text-black outline-none placeholder:text-black/40 focus:ring-1 focus:ring-black"
              />
            </label>

            <button
              type="submit"
              className="h-12 w-full cursor-pointer bg-black px-5 text-[13px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-85 disabled:cursor-wait disabled:opacity-50"
            >
              {isPending ? "Sending link…" : "Send reset link"}
            </button>
          </fieldset>

          <p className="pt-2 text-center text-[13px] font-normal uppercase tracking-[0.04em] text-black">
            <Link href="/login" className="underline underline-offset-4 hover:opacity-70 transition-opacity">
              Back to login
            </Link>
          </p>
        </form>
      )}
    </div>
  )
}
