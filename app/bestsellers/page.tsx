import ShopPage from "@/app/shop/page"
export const dynamic = "force-dynamic"
export const metadata = { title: "Bestselling Jeans for Men | SUOS India", description: "Shop SUOS bestsellers — the most popular men's jeans in India. Premium denim, trending fits." }
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return ShopPage({ searchParams: Promise.resolve({ ...await searchParams, filter: "bestsellers" }) })
}
