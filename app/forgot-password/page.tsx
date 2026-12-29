import type { Metadata } from "next"

import { AuthFormPanel } from "@/components/auth/AuthFormPanel"
import { ForgotPasswordPanel } from "@/components/auth/ForgotPasswordPanel"

export const metadata: Metadata = {
  title: "Forgot Password | SUOS",
  description: "Request a password reset link for your SUOS account.",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: false },
}

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-[calc(100svh-var(--header-stack-height))] w-full items-start justify-center bg-white">
      <AuthFormPanel>
        <ForgotPasswordPanel />
      </AuthFormPanel>
    </main>
  )
}
