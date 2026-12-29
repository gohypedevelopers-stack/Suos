import type { Metadata } from "next"
import { notFound } from "next/navigation"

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

  const title = collection.seoTitle || `${collection.title} | SUOS`
  const description =
    collection.seoDescription ||
    collection.description ||
    `Browse the ${collection.title} collection at SUOS.`

  return {
    title,
    description,
    alternates: { canonical: `/collections/${collection.slug}` },
    openGraph: {
      title,
      description,
      url: `/collections/${collection.slug}`,
      type: "website",
      ...(collection.image ? { images: [{ url: collection.image, alt: collection.alt }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(collection.image ? { images: [collection.image] } : {}),
    },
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
    notFound()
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
    name: collection.seoTitle || collection.title,
    description:
      collection.seoDescription ||
      collection.description ||
      `Browse the ${collection.title} collection at SUOS.`,
    url: `https://suosindia.com/collections/${slug}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: products.map((product, i) => ({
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
      { "@type": "ListItem", position: 1, name: "Home", item: "https://suosindia.com" },
      { "@type": "ListItem", position: 2, name: "Jeans for Men", item: "https://suosindia.com/collections/jeans-for-men" },
      { "@type": "ListItem", position: 3, name: collection.title },
    ],
  }

  const faqJsonLd = collection.faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: collection.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      }
    : null

  const safeSeoHtml = collection.seoText
    ? collection.seoText
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
        .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    : ""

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
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      ) : null}
      <CollectionHero
        image={heroImage}
        alt={collection.alt}
        // Sits under the see-through navbar; the navbar's height is added back so
        // the visible image stays the same size.
        heightClassName="-mt-[var(--main-navbar-height)] h-[calc(40vh+var(--main-navbar-height))] min-h-[292px] sm:h-[calc(45vh+var(--main-navbar-height))]"
      />

      {collection.introText ? (
        <p className="mx-auto max-w-3xl px-4 pt-8 text-center text-[14px] leading-[1.6] text-black/70 sm:px-6 lg:px-8">
          {collection.introText}
        </p>
      ) : null}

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

      {safeSeoHtml || collection.faqs.length ? (
        <section className="mx-auto max-w-4xl space-y-10 px-4 py-12 text-black sm:px-6 lg:px-8">
          {safeSeoHtml ? (
            <div
              className="space-y-4 text-[14px] leading-[1.7] text-black/75 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-4 [&_h2]:text-[16px] [&_h2]:font-medium [&_h2]:uppercase [&_h2]:tracking-[0.03em] [&_h2]:text-black [&_h3]:pt-2 [&_h3]:text-[14px] [&_h3]:font-medium [&_h3]:text-black"
              dangerouslySetInnerHTML={{ __html: safeSeoHtml }}
            />
          ) : null}

          {collection.faqs.length ? (
            <div className="border-t border-black/20 pt-8">
              <h2 className="text-[14px] font-medium uppercase tracking-[0.04em] text-black">
                Frequently asked questions
              </h2>
              <div className="mt-5 divide-y divide-black/15 border-y border-black/15">
                {collection.faqs.map((faq) => (
                  <details key={faq.question} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[14px] font-normal text-black marker:hidden">
                      {faq.question}
                      <span aria-hidden="true" className="text-[18px] leading-none transition-transform group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="pb-5 text-[14px] leading-[1.6] text-black/65">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <CollectionBanner {...banner} />
    </main>
  )
}
