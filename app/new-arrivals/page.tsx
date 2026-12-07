import ShopPage from "@/app/shop/page"
export const dynamic = "force-dynamic"
export const metadata = { title: "New Arrivals | SUOS" }
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return ShopPage({ searchParams: Promise.resolve({ ...await searchParams, filter: "new" }) })
}
