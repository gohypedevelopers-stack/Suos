import { SizeGuideView } from "@/components/size-guide/SizeGuideView"
import { getSiteContent } from "@/lib/server/dal/site-content"

export const metadata = {
  title: "Men's Jeans Size Chart & Fit Guide (28 to 36) | SUOS",
  description:
    "SUOS men's jeans size chart: waist, hip, inseam and length for straight, bootcut, regular and cargo fits, sizes 28 to 36, plus how to measure at home.",
  alternates: { canonical: "/size-guide" },
  openGraph: {
    title: "Men's Jeans Size Chart & Fit Guide (28 to 36) | SUOS",
    description:
      "SUOS men's jeans size chart: waist, hip, inseam and length for straight, bootcut, regular and cargo fits, sizes 28 to 36, plus how to measure at home.",
    url: "/size-guide",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Men's Jeans Size Chart & Fit Guide (28 to 36) | SUOS",
    description:
      "SUOS men's jeans size chart: waist, hip, inseam and length for straight, bootcut, regular and cargo fits, sizes 28 to 36, plus how to measure at home.",
  },
}

export const dynamic = "force-dynamic"

/** Figma "Size Guide - Page": heading, fit tabs, jeans diagram and size table. */
export default async function SizeGuidePage() {
  const { sizeGuide } = await getSiteContent()

  return (
    <main className="w-full flex-1 bg-white px-4 pb-20 pt-10 text-black sm:px-6 md:pt-16 lg:px-8">
      <h1 className="type-title max-w-[560px]">
        {sizeGuide.title}
      </h1>
      {sizeGuide.subtitle ? (
        <p className="mt-3 text-[13px] uppercase leading-[1.4] text-black/60 sm:text-[14px]">{sizeGuide.subtitle}</p>
      ) : null}

      <SizeGuideView />

      <section className="mt-14 max-w-3xl space-y-8 border-t border-black/15 pt-10 text-black">
        <div>
          <h2 className="text-[14px] font-medium uppercase tracking-[0.04em] text-black">
            How to measure your jeans size
          </h2>
          <p className="mt-2.5 text-[14px] leading-[1.65] text-black/70">
            Lay your best-fitting jeans flat. Measure straight across the waistband and double it for the waist. Measure the inseam from the crotch seam to the hem. Compare with the chart above.
          </p>
        </div>
        <div>
          <h2 className="text-[14px] font-medium uppercase tracking-[0.04em] text-black">
            Fit notes
          </h2>
          <p className="mt-2.5 text-[14px] leading-[1.65] text-black/70">
            Straight, regular and cargo fits are true to size. Cargo fits (Off Grid and Uncharted) follow the Straight fit chart. We recommend sizing up for all bootcut styles. Still unsure? Our model sizes and heights are listed on every product page.
          </p>
        </div>
        <div>
          <h2 className="text-[14px] font-medium uppercase tracking-[0.04em] text-black">
            Between sizes?
          </h2>
          <p className="mt-2.5 text-[14px] leading-[1.65] text-black/70">
            Pick the larger size for regular, cargo and bootcut fits. Exchanges are easy.
          </p>
        </div>
      </section>
    </main>
  )
}
