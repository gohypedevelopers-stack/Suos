import type { Metadata } from "next"

import { CollectionsHub } from "@/components/collection/CollectionsHub"

export const metadata: Metadata = {
  title: "Men's Jeans Collections — Shop by Fit, Colour & Edit | SUOS",
  description: "Explore SUOS jeans collections for men. Shop by fit — bootcut, straight, relaxed — or browse curated edits. Premium Indian denim with free shipping.",
}

export const dynamic = "force-dynamic"

export default function Page() {
  return <CollectionsHub />
}
