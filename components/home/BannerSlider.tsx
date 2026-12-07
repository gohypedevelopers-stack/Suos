"use client"

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react"
import useEmblaCarousel from "embla-carousel-react"

import { FullWidthBanner } from "@/components/home/FullWidthBanner"
import type { HomeBannerSectionItem } from "@/lib/server/dal/banners"

export function BannerSlider({ banners }: { banners: HomeBannerSectionItem[] }) {
  const paused = useRef(false)
  const [viewportRef, api] = useEmblaCarousel({
    loop: true,
    duration: 15,
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  })
  const subscribe = useCallback((notify: () => void) => {
    if (!api) return () => {}
    api.on("select", notify).on("reInit", notify)
    return () => { api.off("select", notify).off("reInit", notify) }
  }, [api])
  const selected = useSyncExternalStore(subscribe, () => api?.selectedScrollSnap() ?? 0, () => 0)

  useEffect(() => {
    if (!api || banners.length < 2) return
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const timer = window.setInterval(() => {
      if (!paused.current && !document.hidden && !reducedMotion.matches) api.scrollNext()
    }, 900)
    return () => window.clearInterval(timer)
  }, [api, banners.length])

  if (!banners.length) return null

  return (
    <section
      aria-label="SUOS campaigns"
      aria-roledescription="carousel"
      data-reveal="up"
      data-no-text-reveal
      className="campaign-banner relative w-full bg-black"
      onFocusCapture={() => { paused.current = true }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) paused.current = false
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault()
          if (event.key === "ArrowLeft") api?.scrollPrev()
          else api?.scrollNext()
        }
      }}
    >
      <div ref={viewportRef} className="overflow-hidden touch-pan-y">
        <div className="flex">
          {banners.map((banner, index) => (
            <div
              key={banner.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${banners.length}`}
              aria-hidden={index !== selected}
              inert={index !== selected}
              className="min-w-0 flex-[0_0_100%]"
            >
              <FullWidthBanner
                banner={banner}
                fallbackSrc="/home-page-content/hero-2.png"
                defaultAlt="SUOS campaign"
                textPosition="bottom-left"
                animateOnScroll={false}
                className="aspect-[4/5] sm:aspect-[16/7]"
              />
            </div>
          ))}
        </div>
      </div>
      {banners.length > 1 ? (
        <>
          <div className="absolute inset-x-0 bottom-3 flex justify-center sm:bottom-5">
            {banners.map((banner, index) => (
              <button key={banner.id} type="button" aria-label={`Go to banner ${index + 1}`} aria-current={selected === index ? "true" : undefined} onClick={() => api?.scrollTo(index)} className="flex h-11 w-12 cursor-pointer items-center justify-center">
                <span className={`h-[3px] w-8 ${selected === index ? "bg-white" : "bg-white/50"}`} />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}
