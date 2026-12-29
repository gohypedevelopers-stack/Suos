import type { Metadata } from "next"

import { ShippingReturnsPolicy } from "@/components/legal/ShippingReturnsPolicy"
import { getSiteContent } from "@/lib/server/dal/site-content"

export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const { shippingPolicy } = await getSiteContent()
  const title = shippingPolicy.metaTitle || "Shipping, Returns & Exchange Policy | SUOS"
  const description =
    shippingPolicy.metaDescription ||
    "Read the SUOS shipping, returns and exchange policy: delivery timelines across India, how to request an exchange, and how refunds work."
  return {
    title,
    description,
    alternates: { canonical: "/returns-policy" },
    openGraph: { title, description, url: "/returns-policy", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default function ReturnsPolicyPage() {
  return (
    <main className="flex-1 bg-white text-black">
      <ShippingReturnsPolicy />
    </main>
  )
}
