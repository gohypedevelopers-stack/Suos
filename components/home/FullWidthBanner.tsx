import Image from "next/image"
import Link from "next/link"

import { SoundVideo } from "@/components/SoundVideo"
import { bannerFocusProps, isVideoMedia } from "@/lib/banner-media"
import type { HomeBannerSectionItem } from "@/lib/server/dal/banners"
import { cn } from "@/lib/utils"

function BannerMedia({
  src,
  alt,
  className,
  sizes = "100vw",
  focus = {},
}: {
  src: string
  alt: string
  className?: string
  /** The phone/desktop variants are each hidden at the other size. */
  sizes?: string
  /** Crop focus chosen in the admin. */
  focus?: ReturnType<typeof bannerFocusProps>
}) {
  if (isVideoMedia(src)) {
    return (
      <SoundVideo
        src={src}
        preload="auto"
        ariaLabel={alt}
        className={cn("absolute inset-0 h-full w-full object-cover object-center", className, focus.className)}
        style={focus.style}
      />
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={cn("object-cover object-center", className, focus.className)}
      style={focus.style}
    />
  )
}

/**
 * Full-width homepage banner. The whole banner is one link to `ctaLink`;
 * the optional button sits on top and goes to the same place.
 */
export function FullWidthBanner({
  banner,
  fallbackSrc,
  defaultAlt,
  className,
  animateOnScroll = true,
  textPosition = "center",
}: {
  banner: HomeBannerSectionItem
  fallbackSrc: string
  defaultAlt: string
  className?: string
  animateOnScroll?: boolean
  textPosition?: "bottom-left" | "center"
}) {
  const desktopSrc = banner.desktopImageUrl || fallbackSrc
  const alt = banner.title || defaultAlt
  const link = banner.ctaLink?.trim()
  const ctaLabel = textPosition === "center"
    ? banner.ctaText?.trim() || ""
    : banner.ctaText?.trim() || link ? "Shop Now" : ""
  const focus = bannerFocusProps(banner.desktopFocus, banner.mobileFocus)

  const content = (
    <section data-reveal={animateOnScroll ? "up" : undefined} className={cn("group/banner relative w-full overflow-hidden bg-black", animateOnScroll && "hover-zoom", className)}>
      {banner.mobileImageUrl ? (
        <>
          <div className="absolute inset-0 sm:hidden">
            <BannerMedia src={banner.mobileImageUrl} alt={alt} sizes="(max-width: 639px) 100vw, 1px" focus={focus} />
          </div>
          <div className="absolute inset-0 hidden sm:block">
            <BannerMedia src={desktopSrc} alt={alt} sizes="(min-width: 640px) 100vw, 1px" focus={focus} />
          </div>
        </>
      ) : (
        <BannerMedia src={desktopSrc} alt={alt} focus={focus} />
      )}

      {banner.overlayOpacity ? (
        <div
          className="pointer-events-none absolute inset-0 bg-black"
          style={{ opacity: banner.overlayOpacity / 100 }}
        />
      ) : null}

      {banner.title || banner.subtitle || ctaLabel ? (
        <div className={cn(
          "pointer-events-none absolute z-10 text-white",
          textPosition === "center"
            ? "inset-0 flex flex-col items-center justify-center p-3 text-center sm:p-6"
            : "inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent px-4 pb-5 pt-16 pr-14 sm:px-6 sm:pb-7 sm:pr-16 lg:px-8 lg:pb-8 text-left",
        )}>
          {banner.title ? (
            <h3 className={cn("font-heading text-[16px] font-normal uppercase leading-[1.15] tracking-normal sm:text-[22px] lg:text-[28px]", textPosition === "center" && "text-white drop-shadow-md")}>
              {banner.title}
            </h3>
          ) : null}
          {banner.subtitle ? (
            <p className={cn("mt-1.5 text-[11px] font-normal uppercase leading-[1.4] tracking-normal text-white/90 sm:mt-2 sm:text-[13px] md:text-[14px]", textPosition === "bottom-left" && "max-w-[34rem]")}>
              {banner.subtitle}
            </p>
          ) : null}
          {ctaLabel ? (
            <span className={textPosition === "center"
              ? "mt-3 inline-flex h-9 items-center justify-center border border-white/85 bg-black/30 px-4 text-[12px] font-normal uppercase leading-none tracking-[0.01em] text-white shadow-sm backdrop-blur-sm transition group-hover/banner:bg-white/10 sm:mt-5 sm:h-11 sm:px-6 sm:text-[14px]"
              : "mt-3 inline-block text-[12px] font-medium uppercase leading-none tracking-[0.04em] underline underline-offset-[5px] transition-opacity group-hover/banner:opacity-75 sm:mt-4 sm:text-[14px]"
            }>
              {ctaLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </section>
  )

  if (!link) return content

  return (
    <Link
      href={link}
      aria-label={ctaLabel ? `${ctaLabel}${banner.title ? ` – ${banner.title}` : ""}` : alt}
      className="block cursor-pointer"
    >
      {content}
    </Link>
  )
}
