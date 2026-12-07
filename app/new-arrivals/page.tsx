import ShopPage from "@/app/shop/page"
export const dynamic = "force-dynamic"
export const metadata = { title: "New Arrivals — Latest Jeans for Men | SUOS", description: "Discover the newest jeans at SUOS. Fresh styles in bootcut, straight & relaxed fits — crafted in India." }
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return ShopPage({ searchParams: Promise.resolve({ ...await searchParams, filter: "new" }) })
}
