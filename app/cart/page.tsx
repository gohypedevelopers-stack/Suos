import type { Metadata } from "next"

import { ShoppingBagPage } from "@/components/cart/ShoppingBagPage"
import { getSiteContent } from "@/lib/server/dal/site-content"
import { listPublishedProducts } from "@/lib/server/dal/products"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Shopping Bag | SUOS",
  description: "Review and manage your SUOS shopping bag before checkout.",
  robots: { index: false, follow: true },
}

export default async function CartPage() {
  const content = await getSiteContent()
  const ids = content.cartPage.recommendationProductIds ?? []
  const recommendations = ids.length ? await listPublishedProducts({ ids }) : []
  return <ShoppingBagPage recommendations={recommendations} />
}
