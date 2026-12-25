import { BannerMedia } from "@/components/home/BannerMedia"
import Link from "next/link"
import { Heart } from "lucide-react"

import { cn } from "@/lib/utils"
import { bannerFocusProps } from "@/lib/banner-media"
import type { HomeEditorialBanner } from "@/lib/server/dal/banners"

type DenimPanelProps = {
  src: string
  alt: string
  mobileSrc?: string | null
  href?: string | null
  className?: string
  imageClassName?: string
  /** Crop focus chosen in the admin. */
  focus?: ReturnType<typeof bannerFocusProps>
  sizes?: string
  /** Figma marks the two jacket shots as shoppable with a heart in the corner. */
  showHeart?: boolean
}

function DenimPanel({
  src,
  alt,
  mobileSrc,
  href,
  className,
  imageClassName,
  focus = {},
  sizes = "(max-width: 767px) 100vw, 50vw",
  showHeart = false,
}: DenimPanelProps) {
  const content = (
    <div data-reveal="up" className={cn("relative overflow-hidden bg-[#f3f0ea]", className)}>
      {mobileSrc ? (
        <>
          <div className="relative block sm:hidden w-full h-full">
            <BannerMedia
              src={mobileSrc}
              alt={alt}
              fill
              sizes="(max-width: 639px) 100vw, 1px"
              className={cn("object-cover object-center", imageClassName, focus.className)}
              style={focus.style}
            />
          </div>
          <div className="relative hidden sm:block w-full h-full">
            <BannerMedia
              src={src}
              alt={alt}
              fill
              sizes="(max-width: 639px) 1px, 50vw"
              className={cn("object-cover object-center", imageClassName, focus.className)}
              style={focus.style}
            />
          </div>
        </>
      ) : (
        <BannerMedia
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className={cn("object-cover object-center", imageClassName, focus.className)}
              style={focus.style}
        />
      )}
      {showHeart ? (
        <Heart
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 z-10 size-[18px] fill-transparent stroke-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)] sm:right-4 sm:top-4 sm:size-5"
          strokeWidth={1.6}
        />
      ) : null}
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="block group">
        {content}
      </Link>
    )
  }

  return content
}

export function DenimEditorialSection({
  banners,
}: {
  banners?: HomeEditorialBanner[]
}) {
  const banner0 = banners?.find((b) => b.position === 0)
  const banner1 = banners?.find((b) => b.position === 1)
  const banner2 = banners?.find((b) => b.position === 2)

  if (!banner0 && !banner1 && !banner2) return null

  const topCount = Number(Boolean(banner0)) + Number(Boolean(banner1))

  const bottomFocus = banner2 ? bannerFocusProps(banner2.desktopFocus, banner2.mobileFocus) : {}
  const bottomPanel = banner2 ? (
    <div data-reveal="up" className="relative overflow-hidden bg-[#f3f0ea] aspect-[17/9] md:aspect-[20/9]">
      {banner2.mobileImageUrl ? (
        <>
          <div className="relative block sm:hidden w-full h-full">
            <BannerMedia
              src={banner2.mobileImageUrl}
              alt={banner2.title || "Model reclining in a denim look across stacked screens"}
              fill
              sizes="(max-width: 639px) 100vw, 1px"
              className={cn("object-cover object-[center_44%]", bottomFocus.className)}
              style={bottomFocus.style}
            />
          </div>
          <div className="relative hidden sm:block w-full h-full">
            <BannerMedia
              src={banner2.desktopImageUrl}
              alt={banner2.title || "Model reclining in a denim look across stacked screens"}
              fill
              sizes="(min-width: 640px) 100vw, 1px"
              className={cn("object-cover object-[center_44%]", bottomFocus.className)}
              style={bottomFocus.style}
            />
          </div>
        </>
      ) : (
        <BannerMedia
          src={banner2.desktopImageUrl}
          alt={banner2.title || "Model reclining in a denim look across stacked screens"}
          fill
          sizes="100vw"
          className={cn("object-cover object-[center_44%]", bottomFocus.className)}
          style={bottomFocus.style}
        />
      )}
    </div>
  ) : null

  return (
    <section className="w-full bg-white text-black">
      <h2 className="sr-only">Denim editorial</h2>

      {topCount > 0 ? (
        <div
          className={cn(
            "reveal-stagger grid grid-cols-1 gap-0 bg-white",
            topCount === 2 ? "md:grid-cols-2" : "md:grid-cols-1",
          )}
        >
          {banner0 ? (
            <DenimPanel
              src={banner0.desktopImageUrl}
              mobileSrc={banner0.mobileImageUrl}
              alt={banner0.title || "Model sitting in a denim set on a chair"}
              href={banner0.ctaLink}
              className="aspect-square w-full"
              imageClassName="object-[center_22%]"
              focus={bannerFocusProps(banner0.desktopFocus, banner0.mobileFocus)}
              showHeart
            />
          ) : null}
          {banner1 ? (
            <DenimPanel
              src={banner1.desktopImageUrl}
              mobileSrc={banner1.mobileImageUrl}
              alt={banner1.title || "Model sitting in denim beside greenery"}
              href={banner1.ctaLink}
              className="aspect-square w-full"
              imageClassName="object-[center_32%]"
              focus={bannerFocusProps(banner1.desktopFocus, banner1.mobileFocus)}
              showHeart
            />
          ) : null}
        </div>
      ) : null}

      {bottomPanel ? (
        banner2?.ctaLink ? (
          <Link href={banner2.ctaLink} className="block group">
            {bottomPanel}
          </Link>
        ) : (
          bottomPanel
        )
      ) : null}
    </section>
  )
}
