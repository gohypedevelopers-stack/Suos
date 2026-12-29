import type { Metadata } from "next"

import { AuthFormPanel } from "@/components/auth/AuthFormPanel"
import { ResetPasswordPanel } from "@/components/auth/ResetPasswordPanel"

export const metadata: Metadata = {
  title: "Reset Password | SUOS",
  description: "Set a new password for your SUOS account.",
  alternates: { canonical: "/reset-password" },
  robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams

  return (
    <main className="flex min-h-[calc(100svh-var(--header-stack-height))] w-full items-start justify-center bg-white">
      <AuthFormPanel>
        <ResetPasswordPanel token={token ?? null} />
      </AuthFormPanel>
    </main>
  )
}
