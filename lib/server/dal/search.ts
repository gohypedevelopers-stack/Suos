import "server-only"

import { formatRupees } from "@/lib/utils"
import { getPrisma } from "@/lib/server/db"
import { findSpellingSuggestion } from "@/lib/search/fuzzy"
import { catalogMatchScore } from "@/lib/search/catalog-match"
import { parseProductPageContent } from "@/lib/product-page-content"

function imageUrl(objectKey: string) {
  if (objectKey.startsWith("/")) {
    return objectKey
  }

  if (objectKey.startsWith("uploads/")) {
    return `/${objectKey}`
  }

  const baseUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "")
  return baseUrl ? `${baseUrl}/${objectKey}` : null
}

function extractOptionValues(optionValues: any): string[] {
  if (!optionValues) return []
  if (typeof optionValues === "string") return [optionValues.toLowerCase()]
  if (typeof optionValues === "object") {
    return Object.values(optionValues).flatMap((val) => {
      if (typeof val === "string") return [val.toLowerCase()]
      if (typeof val === "object" && val !== null && "name" in val) {
        return [String((val as any).name).toLowerCase()]
      }
      return []
    })
  }
  return []
}

export type SearchProductResult = {
  id: string
  title: string
  shortName: string
  slug: string
  categoryName: string | null
  price: string
  compareAtPrice: string | null
  image: string
  alt: string
  badge?: string
  isInStock: boolean
  score: number
}

export type SearchCategoryResult = {
  id: string
  name: string
  slug: string
}

export type SearchCollectionResult = {
  id: string
  title: string
  slug: string
}

export type SearchResponse = {
  query: string
  suggestion: string | null
  hasExactMatch: boolean
  products: SearchProductResult[]
  categories: SearchCategoryResult[]
  collections: SearchCollectionResult[]
  totalCount: number
}

export async function searchCatalog(rawQuery: string): Promise<SearchResponse> {
  const query = (rawQuery || "").trim().toLowerCase()

  if (!query) {
    return {
      query: "",
      suggestion: null,
      hasExactMatch: true,
      products: [],
      categories: [],
      collections: [],
      totalCount: 0,
    }
  }

  const prisma = getPrisma()

  // Fetch all active products, categories, collections
  const [products, categories, collections] = await Promise.all([
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        pageContent: true,
        tags: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        collections: {
          select: {
            collection: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        },
        variants: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            title: true,
            price: true,
            compareAtPrice: true,
            inventoryQuantity: true,
            optionValues: true,
          },
        },
        images: {
          orderBy: { position: "asc" },
          take: 1,
          select: {
            objectKey: true,
            altText: true,
          },
        },
      },
    }),
    prisma.category.findMany({
      where: { status: "ACTIVE", visible: true },
      select: { id: true, name: true, slug: true },
    }),
    prisma.collection.findMany({
      where: { isPublished: true },
      select: { id: true, title: true, slug: true },
    }),
  ])

  // Build dictionary of words from store & fashion catalog
  const dictionarySet = new Set<string>()
  const commonFashionTerms = [
    "denim", "denims", "jeans", "jean", "bootcut", "straight", "wide", "baggy", "relaxed",
    "skinny", "low", "waist", "jacket", "jackets", "t-shirt", "tee", "shirt", "pant", "pants",
    "trouser", "trousers", "oversized", "black", "white", "blue", "brown", "beige", "ivory",
    "charcoal", "collection", "cotton", "bestseller", "arrival", "classic", "vintage", "fit",
    "cargo", "cargos", "wash", "distressed", "tailored", "monochrome", "royal"
  ]
  commonFashionTerms.forEach((t) => dictionarySet.add(t))

  // Add words from existing products, categories, collections, and variant attributes
  products.forEach((p) => {
    `${p.title} ${parseProductPageContent(p.pageContent).shortName}`.split(/\s+/).forEach((w) => {
      const clean = w.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
      if (clean.length > 1) dictionarySet.add(clean)
    })
    if (p.category?.name) {
      p.category.name.split(/\s+/).forEach((w) => {
        const clean = w.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
        if (clean.length > 1) dictionarySet.add(clean)
      })
    }
    p.tags.forEach((tag) => {
      tag.split(/\s+/).forEach((w) => {
        const clean = w.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
        if (clean.length > 1) dictionarySet.add(clean)
      })
    })
    p.variants.forEach((v) => {
      extractOptionValues(v.optionValues).forEach((val) => {
        val.split(/\s+/).forEach((w) => {
          const clean = w.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
          if (clean.length > 1) dictionarySet.add(clean)
        })
      })
    })
  })

  categories.forEach((c) => {
    c.name.split(/\s+/).forEach((w) => {
      const clean = w.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
      if (clean.length > 1) dictionarySet.add(clean)
    })
  })

  collections.forEach((c) => {
    c.title.split(/\s+/).forEach((w) => {
      const clean = w.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
      if (clean.length > 1) dictionarySet.add(clean)
    })
  })

  const dictionary = Array.from(dictionarySet)
  const suggestion = findSpellingSuggestion(query, dictionary)

  // Score & rank products
  const scoredProducts: Array<SearchProductResult & { score: number }> = []
  let foundDirectMatch = false

  for (const product of products) {
    const shortName = parseProductPageContent(product.pageContent).shortName
    const score = catalogMatchScore(query, shortName, product.title, [
      product.category?.name || "",
      ...product.tags,
      ...product.collections.map((entry) => entry.collection.title),
      ...product.variants.flatMap((variant) => extractOptionValues(variant.optionValues)),
    ])
    if (score > 0) {
      foundDirectMatch = true
      const variant = product.variants[0]
      const image = product.images[0]
      const imageSrc = image ? (imageUrl(image.objectKey) ?? "") : ""

      const badge = product.tags.find((t) =>
        ["NEW ARRIVAL", "BESTSELLER", "SALE", "HOT", "TRENDING", "LIMITED"].includes(t.toUpperCase())
      )?.toUpperCase()

      scoredProducts.push({
        id: product.id,
        title: product.title,
        shortName,
        slug: product.slug,
        categoryName: product.category?.name ?? null,
        price: variant ? formatRupees(variant.price) : "N/A",
        compareAtPrice: variant?.compareAtPrice ? formatRupees(variant.compareAtPrice) : null,
        image: imageSrc,
        alt: image?.altText || product.title,
        badge,
        isInStock: product.variants.some((v) => v.inventoryQuantity > 0),
        score,
      })
    }
  }

  // Sort products by score descending
  scoredProducts.sort((a, b) => b.score - a.score)

  const matchedCategories = categories.filter((cat) => catalogMatchScore(query, cat.name, "") > 0)
  const matchedCollections = collections.filter((col) => catalogMatchScore(query, col.title, "") > 0)

  // Behavioural analytics: what shoppers search for and what returns nothing.
  if (query.length >= 2) {
    void prisma.searchLog
      .create({
        data: {
          query: rawQuery.trim().slice(0, 200),
          normalized: query.slice(0, 200),
          resultCount: scoredProducts.length,
          suggestion: suggestion && suggestion !== query ? suggestion.slice(0, 200) : null,
        },
      })
      .catch(() => {})
  }

  return {
    query: rawQuery,
    suggestion: suggestion && suggestion.toLowerCase() !== query.toLowerCase() ? suggestion : null,
    hasExactMatch: foundDirectMatch,
    products: scoredProducts.slice(0, 12),
    categories: matchedCategories.slice(0, 4),
    collections: matchedCollections.slice(0, 4),
    totalCount: scoredProducts.length,
  }
}

/**
 * Automatic "Trending searches" for the search panel: the terms shoppers
 * searched most in the last `days` days that found at least one product.
 * Search runs as people type, so partial words ("jac", "jack") are logged
 * too; where one term starts with another, the longer (finished) word is
 * kept. Terms under 3 letters or searched only once are ignored.
 */
export async function listTrendingSearchTerms(limit = 6, days = 30): Promise<string[]> {
  try {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    const rows = await getPrisma().searchLog.groupBy({
      by: ["normalized"],
      where: { createdAt: { gte: since }, resultCount: { gt: 0 } },
      _count: { _all: true },
      orderBy: { _count: { normalized: "desc" } },
      take: 60,
    })

    const picked: string[] = []
    for (const row of rows) {
      const term = row.normalized.trim()
      if (term.length < 3 || row._count._all < 2) continue
      // A longer term that starts with a picked one is the finished word
      // ("jacket" over "jack"): it takes that slot.
      const shorterIndex = picked.findIndex((other) => term.startsWith(other))
      if (shorterIndex !== -1) {
        picked[shorterIndex] = term
        continue
      }
      if (picked.some((other) => other.startsWith(term))) continue
      if (picked.length < limit) picked.push(term)
    }
    return picked.map((term) => term.toUpperCase())
  } catch (error) {
    console.error("Failed to load trending searches:", error)
    return []
  }
}
