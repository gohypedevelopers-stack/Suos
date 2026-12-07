import { notFound } from "next/navigation"
import ShopPage from "@/app/shop/page"
import { getPrisma } from "@/lib/server/db"
export const dynamic = "force-dynamic"
export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { slug } = await params
  const category = await getPrisma().category.findFirst({ where: { slug, status: "ACTIVE", visible: true }, select: { slug: true } })
  if (!category) notFound()
  return ShopPage({ searchParams: Promise.resolve({ ...await searchParams, category: category.slug }) })
}
