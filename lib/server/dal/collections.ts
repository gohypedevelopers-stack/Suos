import { listPublishedProducts } from "@/lib/server/dal/products"
import "server-only"

import { formatRupees } from "@/lib/utils"
import { requirePermission } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"
import { parseCollectionPageContent, type CollectionPageImage, type CollectionPageContent } from "@/lib/validations/collection"

function imageUrl(objectKey: string | null) {
  if (!objectKey) return null

  if (objectKey.startsWith("/")) {
    return objectKey
  }

  if (objectKey.startsWith("uploads/")) {
    return `/${objectKey}`
  }

  const baseUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "")
  return baseUrl ? `${baseUrl}/${objectKey}` : null
}

export type AdminCollectionListItem = {
  id: string
  title: string
  slug: string
  description: string | null
  isPublished: boolean
  productCount: number
  image: { url: string | null; altText: string | null } | null
}

export type AdminCollectionProduct = {
  id: string
  title: string
  sku: string | null
  price: string | null
  status: "DRAFT" | "ACTIVE" | "ARCHIVED"
  image: { url: string | null; altText: string | null } | null
}

/** A page image with its preview URL, for the admin editor. */
export type AdminCollectionPageImage = CollectionPageImage & { url: string | null }

function withUrl(image: CollectionPageImage): AdminCollectionPageImage {
  return { ...image, url: imageUrl(image.objectKey) }
}

export type AdminCollectionEditor = {
  id: string
  title: string
  slug: string
  description: string | null
  isPublished: boolean
  image: { objectKey: string; url: string | null; altText: string | null } | null
  pageContent: {
    shopBlock: CollectionPageContent["shopBlock"]
    editorialImages: AdminCollectionPageImage[]
    banner: AdminCollectionPageImage | null
    seoTitle: string
    seoDescription: string
    introText: string
    seoText: string
    faqs: CollectionPageContent["faqs"]
    showInCollections: boolean
  }
  products: AdminCollectionProduct[]
}

function toCollectionProduct(product: {
  id: string
  title: string
  status: "DRAFT" | "ACTIVE" | "ARCHIVED"
  variants: { sku: string; price: { toString(): string } }[]
  images: { objectKey: string; altText: string | null }[]
}): AdminCollectionProduct {
  const variant = product.variants[0]
  const image = product.images[0]

  return {
    id: product.id,
    title: product.title,
    status: product.status,
    sku: variant?.sku ?? null,
    price: variant?.price.toString() ?? null,
    image: image
      ? { url: imageUrl(image.objectKey), altText: image.altText }
      : null,
  }
}

export async function listCollectionsForAdmin(): Promise<
  AdminCollectionListItem[]
> {
  await requirePermission("collections.view")
  const prisma = getPrisma()
  const collections = await prisma.collection.findMany({
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      isPublished: true,
      imageObjectKey: true,
      imageAltText: true,
      _count: { select: { products: true } },
    },
  })

  return collections.map((collection) => ({
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    description: collection.description,
    isPublished: collection.isPublished,
    productCount: collection._count.products,
    image: collection.imageObjectKey
      ? {
          url: imageUrl(collection.imageObjectKey),
          altText: collection.imageAltText,
        }
      : null,
  }))
}

export async function listProductsForCollectionAssignment(): Promise<
  AdminCollectionProduct[]
> {
  await requirePermission("collections.view")
  const prisma = getPrisma()
  const products = await prisma.product.findMany({
    orderBy: { title: "asc" },
    select: {
      id: true,
      title: true,
      status: true,
      variants: {
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { sku: true, price: true },
      },
      images: {
        orderBy: { position: "asc" },
        take: 1,
        select: { objectKey: true, altText: true },
      },
    },
  })

  return products.map(toCollectionProduct)
}

export async function getCollectionForAdmin(
  collectionId: string,
): Promise<AdminCollectionEditor | null> {
  await requirePermission("collections.view")
  const prisma = getPrisma()
  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      isPublished: true,
      imageObjectKey: true,
      imageAltText: true,
      pageContent: true,
      products: {
        orderBy: { position: "asc" },
        select: {
          product: {
            select: {
              id: true,
              title: true,
              status: true,
              variants: {
                orderBy: { createdAt: "asc" },
                take: 1,
                select: { sku: true, price: true },
              },
              images: {
                orderBy: { position: "asc" },
                take: 1,
                select: { objectKey: true, altText: true },
              },
            },
          },
        },
      },
    },
  })

  if (!collection) {
    return null
  }

  return {
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    description: collection.description,
    isPublished: collection.isPublished,
    image: collection.imageObjectKey
      ? {
          objectKey: collection.imageObjectKey,
          url: imageUrl(collection.imageObjectKey),
          altText: collection.imageAltText,
        }
      : null,
    pageContent: (() => {
      const content = parseCollectionPageContent(collection.pageContent)
      return {
        shopBlock: content.shopBlock,
        editorialImages: content.editorialImages.map(withUrl),
        banner: content.banner ? withUrl(content.banner) : null,
        seoTitle: content.seoTitle,
        seoDescription: content.seoDescription,
        introText: content.introText,
        seoText: content.seoText,
        faqs: content.faqs,
        showInCollections: content.showInCollections,
      }
    })(),
    products: collection.products.map(({ product }) => toCollectionProduct(product)),
  }
}

export async function listPublishedCollections() {
  const prisma = getPrisma()
  const collections = await prisma.collection.findMany({
    where: { isPublished: true },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      imageObjectKey: true,
      imageAltText: true,
      _count: { select: { products: true } },
    },
  })

  return collections.map((collection) => ({
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    description: collection.description,
    productCount: collection._count.products,
    image: collection.imageObjectKey ? (imageUrl(collection.imageObjectKey) ?? "") : "",
    alt: collection.imageAltText || collection.title,
  }))
}

export async function getPublishedCollectionBySlug(slug: string) {
  const prisma = getPrisma()
  const collection = await prisma.collection.findUnique({
    where: { slug, isPublished: true },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      imageObjectKey: true,
      imageAltText: true,
      pageContent: true,
      products: {
        orderBy: { position: "asc" },
        select: {
          product: {
            select: {
              id: true,
              title: true,
              slug: true,
              description: true,
              status: true,
              tags: true,
              category: { select: { name: true, slug: true } },
              variants: {
                orderBy: { createdAt: "asc" },
                select: {
                  id: true,
                  price: true,
                  compareAtPrice: true,
                  inventoryQuantity: true,
                  optionValues: true,
                },
              },
              images: {
                orderBy: { position: "asc" },
                take: 5,
                select: { objectKey: true, altText: true },
              },
            },
          },
        },
      },
    },
  })

  if (!collection) return null

  const activeProducts = await listPublishedProducts({
    ids: collection.products.filter(({ product }) => product.status === "ACTIVE").map(({ product }) => product.id),
  })

  return {
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    description: collection.description,
    image: collection.imageObjectKey ? (imageUrl(collection.imageObjectKey) ?? "") : "",
    alt: collection.imageAltText || collection.title,
    products: activeProducts,
    // Admin-chosen page images; empty / null means the page picks them automatically.
    ...(() => {
      const content = parseCollectionPageContent(collection.pageContent)
      const toImage = (image: CollectionPageImage) => ({
        src: imageUrl(image.objectKey) ?? "",
        alt: image.alt || collection.title,
        href: image.href || undefined,
        caption: image.caption || undefined,
      })
      return {
        editorialImages: content.editorialImages.map(toImage).filter((image) => image.src),
        banner: content.banner ? toImage(content.banner) : null,
        seoTitle: content.seoTitle,
        seoDescription: content.seoDescription,
        introText: content.introText,
        seoText: content.seoText,
        faqs: content.faqs,
        showInCollections: content.showInCollections,
      }
    })(),
  }
}

export type PublishedCollectionWithImages = {
  shopBlock: CollectionPageContent["shopBlock"]
  id: string
  title: string
  slug: string
  description: string | null
  productCount: number
  image: string
  alt: string
  images: { src: string; alt: string }[]
}

/**
 * Published collections with up to `maxImages` image URLs each: the collection
 * image first, then the first image of each active product (falling back to
 * secondary product images when there are too few products).
 */
export async function listPublishedCollectionsWithImages(
  maxImages = 5,
): Promise<PublishedCollectionWithImages[]> {
  const prisma = getPrisma()
  const collections = await prisma.collection.findMany({
    where: { isPublished: true },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      pageContent: true,
      id: true,
      title: true,
      slug: true,
      description: true,
      imageObjectKey: true,
      imageAltText: true,
      _count: {
        select: { products: { where: { product: { status: "ACTIVE" } } } },
      },
      products: {
        where: { product: { status: "ACTIVE" } },
        orderBy: { position: "asc" },
        take: 12,
        select: {
          product: {
            select: {
              title: true,
              images: {
                orderBy: { position: "asc" },
                take: 2,
                select: { objectKey: true, altText: true },
              },
            },
          },
        },
      },
    },
  })

  return collections.map((collection) => {
    const image = collection.imageObjectKey
      ? (imageUrl(collection.imageObjectKey) ?? "")
      : ""
    const alt = collection.imageAltText || collection.title
    const images: { src: string; alt: string }[] = []
    const seen = new Set<string>()
    const add = (src: string | null, imageAlt: string) => {
      if (!src || seen.has(src) || images.length >= maxImages) return
      seen.add(src)
      images.push({ src, alt: imageAlt })
    }

    add(image || null, alt)
    const products = collection.products.map(({ product }) => product)
    for (const product of products) {
      const first = product.images[0]
      if (first) add(imageUrl(first.objectKey), first.altText || product.title)
    }
    for (const product of products) {
      const second = product.images[1]
      if (second) add(imageUrl(second.objectKey), second.altText || product.title)
    }

    return {
      shopBlock: parseCollectionPageContent(collection.pageContent).shopBlock,
      id: collection.id,
      title: collection.title,
      slug: collection.slug,
      description: collection.description,
      productCount: collection._count.products,
      image: image || images[0]?.src || "",
      alt,
      images,
    }
  })
}

export type CollectionBannerData = { image: string; alt: string; href?: string }

/**
 * The full-width banner for a collection: the one chosen in Products →
 * Collections, otherwise another collection's main image linking there,
 * otherwise a default. Shared by the collection page and its products' pages.
 */
export function pickCollectionBanner(
  collection: { id: string; banner: { src: string; alt: string; href?: string } | null } | null,
  collections: { id: string; slug: string; image: string; alt: string }[],
): CollectionBannerData {
  if (collection?.banner?.src) {
    return { image: collection.banner.src, alt: collection.banner.alt, href: collection.banner.href }
  }
  const source = collections.find((item) => item.id !== collection?.id && item.image)
  return source
    ? { image: source.image, alt: source.alt, href: `/collections/${source.slug}` }
    : { image: "/home-page-content/hero-2.png", alt: "SUOS", href: "/shop" }
}

/** Banner for a collection by slug (null slug = no collection: the fallback banner). */
export async function getCollectionBanner(slug: string | null): Promise<CollectionBannerData> {
  const [collection, collections] = await Promise.all([
    slug ? getPublishedCollectionBySlug(slug) : Promise.resolve(null),
    listPublishedCollectionsWithImages(),
  ])
  return pickCollectionBanner(collection, collections)
}
