import Image from "next/image"
import Link from "next/link"
import { Check } from "lucide-react"

import { ReturnsForm } from "@/components/storefront/ReturnsForm"
import { getSiteContent } from "@/lib/server/dal/site-content"

export const metadata = {
  title: "Returns & Exchanges | SUOS India",
  description: "Request a return or exchange for your SUOS order. Enter your order details and we will guide you through the next steps.",
  alternates: { canonical: "/returns" },
  robots: { index: false, follow: true },
}

export const dynamic = "force-dynamic"

export default async function ReturnsPage() {
  const { returnsPage } = await getSiteContent()

  return (
    <main className="min-h-[calc(100svh-var(--header-stack-height))] bg-white text-black">
      <div className="grid min-h-[calc(100svh-var(--header-stack-height))] lg:grid-cols-2">
        <section className="relative hidden min-h-full overflow-hidden bg-[#b5aa9c] lg:block">
          <Image
            src={returnsPage.image}
            alt="Model wearing a denim jacket from the SUOS collection"
            fill
            priority
            sizes="50vw"
            className="object-cover object-center"
          />
        </section>

        <section className="flex items-center justify-center px-6 py-14 sm:px-12 lg:px-20 xl:px-24">
          <div className="w-full max-w-[474px]">
            <h1 className="type-title">
              {returnsPage.title}
            </h1>

            <ReturnsForm />

            <ul className="mt-10 space-y-3.5 text-[13px] font-normal leading-[1.5] tracking-[0.01em]">
              {returnsPage.conditions.map((condition) => (
                <li key={condition} className="flex items-start gap-3">
                  <span className="mt-[3px] inline-flex size-3.5 shrink-0 items-center justify-center border border-black">
                    <Check aria-hidden="true" className="size-2.5 stroke-[2]" />
                  </span>
                  <span>{condition}</span>
                </li>
              ))}
            </ul>

            <div className="mt-9 space-y-2 text-[13px] leading-[1.5] tracking-[0.01em] text-black/60">
              <p>
                Our full{" "}
                <Link href="/returns-policy" className="underline underline-offset-2 hover:text-black">
                  Return &amp; Exchange Policy
                </Link>
              </p>
              <p>
                By proceeding, you accept our{" "}
                <Link href="/terms" className="underline underline-offset-2 hover:text-black">
                  Terms &amp; Conditions
                </Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
