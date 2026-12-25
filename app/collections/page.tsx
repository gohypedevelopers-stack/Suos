import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export default function Page() {
  // Hidden for now; individual /collections/[slug] pages remain active.
  redirect("/shop")
}
