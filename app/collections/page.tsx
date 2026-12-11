import type { Metadata } from "next"
import { permanentRedirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Men's Jeans Collections — Shop by Fit, Colour & Edit | SUOS",
  description: "Explore SUOS jeans collections for men. Shop by fit — bootcut, straight, relaxed — or browse curated edits. Premium Indian denim with free shipping.",
}

export const dynamic = "force-dynamic"

export default function Page() {
  permanentRedirect("/shop")
}
