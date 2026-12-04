"use client"

import Image from "next/image"
import Link from "next/link"

import { ScrollRow } from "@/components/ScrollRow"

export type CartRecommendation = {
  id?: string
  slug?: string
  title?: string
  image: string
  alt: string
  badge?: string | null
}

function RecommendationCard({ image, alt, slug, badge }: CartRecommendation) {
  const cardInner = (
    <div data-row-media className="group relative aspect-[3/4] overflow-hidden bg-[#111]">
      {image ? (
        <Image
          src={image}
          alt={alt}
          fill
          sizes="(max-width: 640px) 28vw, 140px"
          draggable={false}
          className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : null}

      {badge ? (
        <span className="absolute left-1 top-1 whitespace-nowrap bg-black px-1 py-[3px] text-[11px] font-normal uppercase leading-none tracking-[0.06em] text-white">
          {badge}
        </span>
      ) : null}
    </div>
  )

  if (slug) {
    return (
      <Link href={`/products/${slug}`} className="block" draggable={false}>
        {cardInner}
      </Link>
    )
  }

  return <article>{cardInner}</article>
}

/**
 * Cart drawer "You May Also Like": scrolls with a trackpad swipe, the mouse
 * wheel or click-and-drag (no arrows).
 */
export function CartRecommendationsCarousel({
  items,
  isLoading = false,
}: {
  items: CartRecommendation[]
  isLoading?: boolean
}) {
  if (!isLoading && items.length === 0) return null

  return (
    <section>
      <h3 className="text-[14px] font-normal uppercase leading-[1.4] tracking-[0.04em]">
        You May Also Like
      </h3>

      <div className="mt-3">
        {isLoading && items.length === 0 ? (
          <div className="flex gap-2" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="aspect-[3/4] w-[32%] shrink-0 animate-pulse bg-white/10" />
            ))}
          </div>
        ) : (
          <ScrollRow
            label="You may also like"
            wheelScroll
            reveal={false}
            className="cursor-grab gap-2 active:cursor-grabbing"
            showArrows={false}
          >
            {items.map((item) => (
              <div
                key={item.id || item.image}
                className="w-[32%] shrink-0 snap-start transition-opacity duration-500 ease-out starting:opacity-0"
              >
                <RecommendationCard {...item} />
              </div>
            ))}
          </ScrollRow>
        )}
      </div>
    </section>
  )
}
