import { BannerMedia } from "@/components/home/BannerMedia"
import Link from "next/link"

import { bannerFocusProps } from "@/lib/banner-media"
import type { HomeEditorialBanner } from "@/lib/server/dal/banners"
import { cn } from "@/lib/utils"

/** `width` is the panel's share of the viewport on desktop, e.g. "50vw". */
function SplitPanel({ banner, width }: { banner: HomeEditorialBanner; width: string }) {
  const alt = banner.title || "SUOS editorial"
  const focus = bannerFocusProps(banner.desktopFocus, banner.mobileFocus, "md")

  const media = (
    <div data-reveal="zoom" data-parallax className="hover-zoom relative aspect-[4/5] h-full w-full overflow-hidden bg-[#f3f0ea] md:aspect-auto">
      {banner.mobileImageUrl ? (
        <>
          <BannerMedia
            src={banner.mobileImageUrl}
            alt={alt}
            fill
            sizes="(max-width: 767px) 100vw, 1px"
            className={cn("object-cover object-center md:hidden", focus.className)}
            style={focus.style}
          />
          <BannerMedia
            src={banner.desktopImageUrl}
            alt={alt}
            fill
            sizes={`(max-width: 767px) 1px, ${width}`}
            className={cn("hidden object-cover object-center md:block", focus.className)}
            style={focus.style}
          />
        </>
      ) : (
        <BannerMedia src={banner.desktopImageUrl} alt={alt} fill sizes={`(max-width: 767px) 100vw, ${width}`} className={cn("object-cover object-center", focus.className)} style={focus.style} />
      )}
    </div>
  )

  const link = banner.ctaLink?.trim()
  // Heading, description and button text are edited per banner in
  // Dashboard → Banners → Split Pair → "Text & CTA Button".
  const ctaLabel = banner.ctaText?.trim() || (link ? "Shop now" : "")
  const hasCopy = Boolean(banner.title || banner.subtitle || ctaLabel)

  const panel = (
    <div className="group/split relative h-full">
      {media}
      {hasCopy ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/55 via-black/20 to-transparent px-4 pb-5 pt-16 pr-14 text-white sm:px-6 sm:pb-7 sm:pr-16 lg:px-8 lg:pb-8">
          {banner.title ? (
            <h3 className="font-heading text-[18px] font-normal uppercase leading-[1.15] tracking-normal sm:text-[22px] lg:text-[26px]">
              {banner.title}
            </h3>
          ) : null}
          {banner.subtitle ? (
            <p className="mt-1.5 max-w-[34rem] text-[12px] font-normal leading-[1.4] text-white/90 sm:mt-2 sm:text-[14px]">
              {banner.subtitle}
            </p>
          ) : null}
          {ctaLabel ? (
            <span className="mt-3 inline-block text-[12px] font-medium uppercase leading-none tracking-[0.04em] underline underline-offset-[5px] transition-opacity group-hover/split:opacity-75 sm:mt-4 sm:text-[13px]">
              {ctaLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )

  if (!link) return panel

  return (
    <Link href={link} aria-label={banner.title || ctaLabel || alt} className="block h-full">
      {panel}
    </Link>
  )
}

/**
 * Two images side by side directly below the hero (two equal halves:
 * left and right). Hidden until both SPLIT slots
 * are uploaded in Banners.
 */
export function SplitBannerSection({ banners }: { banners?: HomeEditorialBanner[] }) {
  const left = banners?.find((b) => b.position === 0)
  const right = banners?.find((b) => b.position === 1)
  if (!left || !right) return null

  return (
    <section className="reveal-stagger grid w-full grid-cols-1 bg-white md:aspect-[1440/777] md:grid-cols-2">
      <h2 className="sr-only">Editorial</h2>
      <SplitPanel banner={left} width="50vw" />
      <SplitPanel banner={right} width="50vw" />
    </section>
  )
}
