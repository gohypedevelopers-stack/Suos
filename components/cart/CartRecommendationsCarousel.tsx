"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel"

export type CartRecommendation = {
  id?: string
  slug?: string
  title?: string
  image: string
  alt: string
  badge?: string | null
  price?: string | null
  compareAtPrice?: string | null
}

function RecommendationCard({ image, alt, title, slug, badge, price, compareAtPrice }: CartRecommendation) {
  const displayPrice = price && price !== "N/A" ? price : null
  const displayCompareAt =
    compareAtPrice && compareAtPrice !== "N/A" && compareAtPrice !== displayPrice ? compareAtPrice : null

  const cardInner = (
    <div className="group flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-white">
        {image ? (
          <Image
            src={image}
            alt={alt}
            fill
            sizes="(max-width: 640px) 32vw, 220px"
            quality={90}
            loading="eager"
            draggable={false}
            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : null}

        {badge ? (
          <span className="absolute left-1 top-1 whitespace-nowrap bg-black px-1 py-[3px] text-[10px] font-normal uppercase leading-none tracking-[0.06em] text-white">
            {badge}
          </span>
        ) : null}
      </div>

      {title || displayPrice ? (
        <div className="mt-2 space-y-1">
          {title ? (
            <p className="line-clamp-2 text-[11px] font-normal uppercase leading-[1.3] tracking-[0.02em] text-white/90 transition-opacity group-hover:opacity-75">
              {title}
            </p>
          ) : null}
          {displayPrice ? (
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[11px] font-normal leading-none tracking-[0.02em] text-white">
              {displayCompareAt ? (
                <span className="text-[10px] text-white/45 line-through">{displayCompareAt}</span>
              ) : null}
              <span>{displayPrice}</span>
            </p>
          ) : null}
        </div>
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
 * Cart drawer "You May Also Like": drags horizontally with mouse or touch,
 * scrolls sideways on horizontal trackpad swipes, and leaves vertical wheel
 * scrolling to the cart drawer.
 */
export function CartRecommendationsCarousel({
  items,
  isLoading = false,
}: {
  items: CartRecommendation[]
  isLoading?: boolean
}) {
  const [api, setApi] = useState<CarouselApi>()

  useEffect(() => {
    if (!api) return
    const root = api.rootNode()

    const onWheel = (event: WheelEvent) => {
      // Only intercept horizontal trackpad/wheel swipes; vertical scroll passes to the drawer.
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || event.deltaX === 0) return
      if (!api.canScrollPrev() && !api.canScrollNext()) return

      event.preventDefault()
      event.stopPropagation()

      const engine = api.internalEngine()
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientWidth : 1
      const nextTarget = engine.limit.constrain(engine.target.get() - event.deltaX * scale)
      engine.scrollBody.useDuration(0).useBaseFriction()
      engine.target.set(nextTarget)
      engine.animation.start()
    }

    root.addEventListener("wheel", onWheel, { passive: false })
    return () => root.removeEventListener("wheel", onWheel)
  }, [api])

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
              <div key={index} className="w-[32%] shrink-0 space-y-2">
                <div className="aspect-[3/4] animate-pulse bg-white/10" />
                <div className="h-2.5 w-4/5 animate-pulse bg-white/10" />
                <div className="h-2.5 w-2/5 animate-pulse bg-white/10" />
              </div>
            ))}
          </div>
        ) : (
          <Carousel
            setApi={setApi}
            opts={{
              align: "start",
              loop: false,
              dragFree: true,
            }}
            className="w-full select-none overscroll-x-contain cursor-grab active:cursor-grabbing"
            aria-label="You may also like carousel"
          >
            <CarouselContent className="-ml-2">
              {items.map((item) => (
                <CarouselItem
                  key={item.id || item.image}
                  className="basis-[32%] pl-2"
                >
                  <RecommendationCard {...item} />
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        )}
      </div>
    </section>
  )
}
