import type { Metadata } from "next"
import { notFound } from "next/navigation"
import ShopPage from "@/app/shop/page"
import { getPrisma } from "@/lib/server/db"
export const dynamic = "force-dynamic"
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const category = await getPrisma().category.findFirst({ where: { slug, status: "ACTIVE", visible: true }, select: { name: true, slug: true } })
  if (!category) return { title: "Category Not Found | SUOS" }
  return {
    title: `${category.name} | SUOS India`,
    description: `Browse ${category.name} at SUOS. Premium denim made in India.`,
    alternates: { canonical: `/categories/${category.slug}` },
  }
}
export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { slug } = await params
  const category = await getPrisma().category.findFirst({ where: { slug, status: "ACTIVE", visible: true }, select: { slug: true } })
  if (!category) notFound()
  return ShopPage({ searchParams: Promise.resolve({ ...await searchParams, category: category.slug }) })
}
