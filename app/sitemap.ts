import type { MetadataRoute } from "next"

import { getPrisma } from "@/lib/server/db"
import { getSiteUrl } from "@/lib/server/env"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/new-arrivals`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${siteUrl}/bestsellers`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/size-guide`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/returns-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ]

  try {
    const prisma = getPrisma()
    const r2Base = process.env.R2_PUBLIC_URL?.replace(/\/$/, "")
    const toImageUrl = (objectKey: string) => {
      if (objectKey.startsWith("http://") || objectKey.startsWith("https://")) return objectKey
      if (objectKey.startsWith("/")) return `${siteUrl}${objectKey}`
      if (objectKey.startsWith("uploads/")) return `${siteUrl}/${objectKey}`
      return r2Base ? `${r2Base}/${objectKey}` : null
    }

    const [products, collections, categories] = await Promise.all([
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        select: {
          slug: true,
          updatedAt: true,
          images: { orderBy: { position: "asc" }, select: { objectKey: true }, take: 5 },
        },
        orderBy: { updatedAt: "desc" },
        take: 5000,
      }),
      prisma.collection.findMany({
        where: { isPublished: true },
        select: { slug: true, updatedAt: true },
        take: 1000,
      }),
      prisma.category.findMany({
        where: {
          status: "ACTIVE",
          visible: true,
          products: { some: { status: "ACTIVE" } },
        },
        select: { slug: true, updatedAt: true },
        take: 500,
      }),
    ])

    return [
      ...staticPages,
      ...collections.map((collection) => ({
        url: `${siteUrl}/collections/${collection.slug}`,
        lastModified: collection.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...categories.map((category) => ({
        url: `${siteUrl}/categories/${category.slug}`,
        lastModified: category.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      })),
      ...products.map((product) => {
        const images = product.images
          .map((img) => toImageUrl(img.objectKey))
          .filter((url): url is string => Boolean(url))
        return {
          url: `${siteUrl}/products/${product.slug}`,
          lastModified: product.updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.7,
          ...(images.length ? { images } : {}),
        }
      }),
    ]
  } catch (error) {
    console.error("[sitemap] catalogue unavailable, serving static pages only", error)
    return staticPages
  }
}
