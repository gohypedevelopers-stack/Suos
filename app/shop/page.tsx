import { JsonLd } from "@/components/seo/JsonLd"
import { getPrisma } from "@/lib/server/db"
import type { Metadata } from "next"
import Link from "next/link"

import { ShopHero, type ShopHeroSlide } from "@/components/collection/ShopHero"
import { getCollectionBanner } from "@/lib/server/dal/collections"
import { resolvePage, type ResolvedPage } from "@/lib/page-content"
import { getSiteContent } from "@/lib/server/dal/site-content"
import { CollectionRecommendations } from "@/components/collection/CollectionRecommendations"
import { ProductListing, buildEditorialImages } from "@/components/collection/ProductListing"
import { parseSort, sortProducts } from "@/components/collection/productSort"
import { listPublishedProducts } from "@/lib/server/dal/products"

export const metadata: Metadata = {
  title: "Shop Men's Jeans Online | SUOS India",
  description: "Browse the full SUOS jeans collection — bootcut, straight-fit, relaxed & more. Premium denim made in India. Free shipping on all orders.",
  alternates: { canonical: "/shop" },
  openGraph: {
    title: "Shop Men's Jeans Online | SUOS India",
    description: "Browse the full SUOS jeans collection — bootcut, straight-fit, relaxed & more. Premium denim made in India. Free shipping on all orders.",
    url: "/shop",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shop Men's Jeans Online | SUOS India",
    description: "Browse the full SUOS jeans collection — bootcut, straight-fit, relaxed & more. Premium denim made in India. Free shipping on all orders.",
  },
}

export const dynamic = "force-dynamic"

type SearchParams = { [key: string]: string | string[] | undefined }

const FILTER_TITLES = {
  new: "New Arrivals",
  bestsellers: "Bestsellers",
  sale: "Sale",
} as const

type ShopFilter = keyof typeof FILTER_TITLES

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const query = await searchParams
  const [allProducts, siteContent] = await Promise.all([listPublishedProducts(), getSiteContent()])
  const page = resolvePage("shopPage", siteContent.shopPage)

  const categoryParam = first(query.category)
  const categorySlug = categoryParam ? slugify(categoryParam) : undefined
  const filterParam = first(query.filter)?.toLowerCase()
  const filter: ShopFilter | undefined =
    filterParam && filterParam in FILTER_TITLES ? (filterParam as ShopFilter) : undefined
  const sort = parseSort(query.sort)

  let products = allProducts
  let categoryName: string | undefined

  if (categorySlug) {
    products = products.filter((product) => {
      const category = product.category
      if (!category) return false
      const matches =
        category.slug.toLowerCase() === categorySlug || slugify(category.name) === categorySlug
      if (matches) categoryName ??= category.name
      return matches
    })
  }

  if (filter === "new" || filter === "bestsellers") {
    // Published curated collections take precedence, including an intentionally empty selection.
    const curated = await getPrisma().collection.findFirst({
      where: { slug: filter === "new" ? "new-arrivals" : "bestsellers", isPublished: true },
      select: { products: { orderBy: { position: "asc" }, select: { productId: true } } },
    })
    if (curated) {
      products = curated.products.flatMap(({ productId }) => products.filter((product) => product.id === productId))
    } else {
      const matched = products.filter((product) => filter === "new"
        ? product.badge === "NEW ARRIVAL"
        : ["BESTSELLER", "MOST LOVED"].includes(product.badge || ""))
      // Fallback to newest published products when no curated collection or NEW ARRIVAL badge is set.
      products = matched.length > 0 ? matched : filter === "new" ? products.slice(0, 12) : products
    }
  } else if (filter === "sale") {
    products = products.filter((product) => Boolean(product.compareAtPrice))
  }

  const sorted = sortProducts(
    products,
    sort,
    products.map((product) => product.id),
  )

  const title = [categoryName ?? (categorySlug ? categoryParam : undefined), filter ? FILTER_TITLES[filter] : undefined]
    .filter(Boolean)
    .join(" — ") || "Shop All"

  // Bottom banner: Website content → Shop → Bottom banner; with no image set,
  // a collection's image is used (same fallback as the collection pages).
  const bannerImage = page.text("banner", "src").trim()
  const banner = !page.show("banner")
    ? null
    : bannerImage
    ? { image: bannerImage, alt: page.text("banner", "alt"), href: page.text("banner", "href").trim() || undefined }
    : await getCollectionBanner(null)

  // Top campaign banner: Website content → Shop → Top banner; with no image
  // set, the same collection image as the bottom banner is used.
  const heroImage = page.text("hero", "src").trim()
  const hero = page.show("hero")
    ? {
        image: heroImage || (await getCollectionBanner(null))?.image || "",
        mobileImage: page.text("hero", "mobileSrc").trim() || undefined,
        alt: page.text("hero", "alt"),
        heading: page.text("hero", "heading").trim(),
        buttonText: page.text("hero", "button").trim(),
        href: page.text("hero", "href").trim(),
      }
    : null

  const shownIds = new Set(sorted.map((product) => product.id))
  const gridImages = siteContent.shopPage.gridImages
  const editorialImages = gridImages?.mode === "hidden" ? []
    : gridImages?.mode === "manual"
      ? gridImages.items.flatMap((item) => {
          const product = allProducts.find((entry) => entry.id === item.productId)
          // Omit unpublished products and photos removed from their gallery.
          if (!product || ![product.image, ...(product.gallery ?? [])].includes(item.src)) return []
          return [{ src: item.src, alt: product.title, href: `/products/${product.slug}` }]
        })
      : buildEditorialImages(sorted)
  const recommendations = [
    ...allProducts.filter((product) => !shownIds.has(product.id)),
    ...allProducts.filter((product) => shownIds.has(product.id)),
  ]

  const heroSlides: ShopHeroSlide[] = []
  if (hero?.image) {
    heroSlides.push({
      image: hero.image,
      mobileImage: hero.mobileImage,
      alt: hero.alt,
      heading: hero.heading,
      buttonText: hero.buttonText,
      href: hero.href,
    })
  }
  if (banner && banner.image !== hero?.image) {
    heroSlides.push({
      image: banner.image,
      alt: banner.alt,
      href: banner.href,
    })
  }

  return (
    <main className="flex-1 bg-white">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://suosindia.com/" },
          { "@type": "ListItem", position: 2, name: "Jeans for Men", item: "https://suosindia.com/shop" },
        ],
      }} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Shop Men's Jeans Online",
        description: "Browse the full SUOS jeans collection — bootcut, straight-fit, relaxed & more. Premium denim made in India.",
        url: "https://suosindia.com/shop",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: sorted.slice(0, 20).map((product, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `https://suosindia.com/products/${product.slug}`,
            name: product.title,
          })),
        },
      }} />
      {heroSlides.length > 0 ? <ShopHero slides={heroSlides} /> : null}

      <ProductListing
        title={title}
        mobileLabel={title === "Shop All" ? "All Items" : title}
        products={sorted}
        sort={sort}
        editorialImages={editorialImages}
        emptyState={<EmptyShop page={page} hasFilters={Boolean(categorySlug || filter)} />}
      />

      <div className="-mt-px px-4 sm:px-6 lg:px-8">
        <CollectionRecommendations products={recommendations} />
      </div>

    </main>
  )
}

function EmptyShop({ page, hasFilters }: { page: ResolvedPage; hasFilters: boolean }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center border-t border-black/10 px-4 py-16 text-center">
      <p className="font-heading text-[20px] font-normal uppercase leading-[1.15] tracking-[0.01em] text-black sm:text-[24px]">
        {page.text("empty", "heading")}
      </p>
      <p className="mt-3 max-w-sm text-[14px] leading-[1.4] text-black/60">
        {hasFilters ? page.text("empty", "filteredText") : page.text("empty", "text")}
      </p>
      {hasFilters ? (
        <Link
          href="/shop"
          className="mt-6 inline-flex h-10 min-w-[140px] items-center justify-center border border-black px-6 text-[13px] uppercase leading-none tracking-[0.04em] text-black transition-colors hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:text-[14px]"
        >
          {page.text("empty", "button")}
        </Link>
      ) : null}
    </div>
  )
}
