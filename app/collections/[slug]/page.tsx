import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { CollectionBanner } from "@/components/collection/CollectionBanner"
import { CollectionHero } from "@/components/collection/CollectionHero"
import { ProductListing, buildEditorialImages } from "@/components/collection/ProductListing"
import { parseSort, sortProducts } from "@/components/collection/productSort"
import {
  getPublishedCollectionBySlug,
  listPublishedCollectionsWithImages,
  pickCollectionBanner,
} from "@/lib/server/dal/collections"
import { listPublishedProducts } from "@/lib/server/dal/products"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const collection = await getPublishedCollectionBySlug(slug)

  if (!collection) {
    return {
      title: "Collection Not Found | SUOS",
    }
  }

  return {
    title: `${collection.title} | SUOS`,
    description: collection.description || `Browse the ${collection.title} collection at SUOS.`,
  }
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const [collection, allProducts, collections] = await Promise.all([
    getPublishedCollectionBySlug(slug),
    listPublishedProducts(),
    listPublishedCollectionsWithImages(),
  ])

  if (!collection) {
    // Launch links (Originals, Freedom, Timeless) may point at collections not
    // created or published yet; send shoppers to Shop All instead of a 404.
    redirect("/shop")
  }

  const sort = parseSort(query.sort)
  const products = sortProducts(
    collection.products,
    sort,
    allProducts.map((product) => product.id),
  )

  const heroImage =
    collection.image || collection.products[0]?.image || "/home-page-content/hero-1.png"

  const otherCollections = collections.filter((item) => item.id !== collection.id)
  // Images chosen in Products → Collections win; otherwise pick them automatically.
  const editorialImages = collection.editorialImages.length > 0
    ? collection.editorialImages
    : buildEditorialImages(
    collection.products,
    otherCollections.flatMap((item) =>
      item.images.slice(0, 1).map((image) => ({
        ...image,
        href: `/collections/${item.slug}`,
      })),
    ),
  )

  // A grid photo linked to a product shows that product's name and price under it.
  const productBySlug = new Map(
    [...allProducts, ...collection.products].map((product) => [product.slug, product]),
  )
  const captionedEditorial = editorialImages.map((image) => {
    const slug = image.href?.match(/^\/products\/([^/?#]+)/)?.[1]
    return { ...image, product: slug ? productBySlug.get(decodeURIComponent(slug)) : undefined }
  })

  const banner = pickCollectionBanner(collection, collections)


  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: collection.title,
    description: collection.description || `Browse the ${collection.title} collection at SUOS.`,
    url: `https://suosindia.com/collections/${slug}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: products.slice(0, 20).map((product, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `https://suosindia.com/products/${product.slug}`,
        name: product.title,
      })),
    },
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://suosindia.com/" },
      { "@type": "ListItem", position: 2, name: "Jeans for Men", item: "https://suosindia.com/shop" },
      { "@type": "ListItem", position: 3, name: collection.title, item: `https://suosindia.com/collections/${slug}` },
    ],
  }

  return (
    <main className="flex-1 bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <CollectionHero
        image={heroImage}
        alt={collection.alt}
        // Sits under the see-through navbar; the navbar's height is added back so
        // the visible image stays the same size.
        heightClassName="-mt-[var(--main-navbar-height)] h-[calc(40vh+var(--main-navbar-height))] min-h-[292px] sm:h-[calc(45vh+var(--main-navbar-height))]"
      />

      <ProductListing
        id="products"
        title={collection.title}
        products={products}
        sort={sort}
        editorialImages={captionedEditorial}
        emptyState={
          <p className="py-16 text-center text-[14px] uppercase leading-[1.4] tracking-[0.04em] text-black/55">
            New pieces are on their way. Check back soon.
          </p>
        }
      />

      <div className="mt-0.5">
        <CollectionBanner {...banner} />
      </div>
    </main>
  )
}
