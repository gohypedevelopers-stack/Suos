"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { SoundVideo, VideoSoundButton, useVideoSound } from "@/components/SoundVideo"

import { bannerFocusProps, isVideoMedia } from "@/lib/banner-media"
import { cn } from "@/lib/utils"
import type { HomeHeroBanner } from "@/lib/server/dal/banners"

const defaultFallbackBanner: HomeHeroBanner = {
  id: "default-hero",
  title: null,
  subtitle: null,
  desktopImageUrl: "/home-page-content/hero-1.png",
  mobileImageUrl: "/home-page-content/hero-mobile.jpg",
  ctaText: "Explore Collection",
  ctaLink: "/shop",
  textAlignment: "CENTER",
  overlayOpacity: 15,
}

/** Full-bleed hero media: a muted looping video for .mp4/.webm, otherwise an image. */
function HeroMedia({
  src,
  alt,
  priority,
  sizes = "100vw",
  focus = {},
  muted,
}: {
  src: string
  alt: string
  priority: boolean
  /** Sound is controlled by the hero's single unmute button. */
  muted: boolean
  /** The phone/desktop variants are each hidden at the other size. */
  sizes?: string
  /** Crop focus chosen in the admin. */
  focus?: ReturnType<typeof bannerFocusProps>
}) {
  if (isVideoMedia(src)) {
    return (
      <SoundVideo
        src={src}
        muted={muted}
        preload={priority ? "auto" : "metadata"}
        ariaLabel={alt}
        className={cn("absolute inset-0 h-full w-full object-cover object-center", focus.className)}
        style={focus.style}
      />
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      quality={80}
      className={cn("object-cover object-center w-full h-full", focus.className)}
      style={focus.style}
    />
  )
}

export function Hero({ banners }: { banners?: HomeHeroBanner[] }) {
  const slides = banners && banners.length > 0 ? banners : [defaultFallbackBanner]
  const [activeSlide, setActiveSlide] = useState(0)
  const sectionRef = useRef<HTMLElement | null>(null)
  const { soundOn, toggle: toggleSound } = useVideoSound(sectionRef)
  const activeHasVideo = [slides[activeSlide]?.desktopImageUrl, slides[activeSlide]?.mobileImageUrl].some(isVideoMedia)

  // Continuous auto-rotation every 5 seconds
  useEffect(() => {
    if (slides.length <= 1) return

    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [slides.length])

  return (
    <section
      ref={sectionRef}
      data-parallax="out"
      // The hero copy has its own load animation, so skip the heading mask reveal.
      data-no-text-reveal
      className="relative -mt-[var(--header-stack-height)] w-full h-[100svh] min-h-[580px] bg-black text-white overflow-hidden"
    >
      {slides.map((slide, index) => {
        const isActive = index === activeSlide

        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={cn(
              "absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out",
              isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0",
            )}
          >
            {/* Full-screen hero image covering full viewport without black letterboxing */}
            <div data-parallax-media className="hero-settle relative w-full h-full">
              {slide.mobileImageUrl ? (
                <>
                  <div className="relative block sm:hidden w-full h-full">
                    <HeroMedia src={slide.mobileImageUrl} alt={slide.title || "Hero Banner"} priority={index === 0} sizes="(max-width: 639px) 100vw, 1px" focus={bannerFocusProps(slide.desktopFocus, slide.mobileFocus)} muted={!(soundOn && isActive)} />
                  </div>
                  <div className="relative hidden sm:block w-full h-full">
                    <HeroMedia src={slide.desktopImageUrl} alt={slide.title || "Hero Banner"} priority={index === 0} sizes="(min-width: 640px) 100vw, 1px" focus={bannerFocusProps(slide.desktopFocus, slide.mobileFocus)} muted={!(soundOn && isActive)} />
                  </div>
                </>
              ) : (
                <HeroMedia src={slide.desktopImageUrl} alt={slide.title || "Hero Banner"} priority={index === 0} focus={bannerFocusProps(slide.desktopFocus, slide.mobileFocus)} muted={!(soundOn && isActive)} />
              )}

              {/* Gradient Dark Overlay */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/60"
                style={{
                  opacity: Math.max(0.2, (slide.overlayOpacity ?? 15) / 100),
                }}
              />
            </div>

            {/* The whole slide is clickable; the button below sits on top of it */}
            {slide.ctaLink && (
              <Link
                href={slide.ctaLink}
                tabIndex={slide.ctaText || !isActive ? -1 : undefined}
                className="absolute inset-0 z-10"
                aria-label={slide.title || slide.ctaText || "Hero banner"}
              />
            )}

            {/* Content & CTA – bottom-left, matching the split-banner style. */}
            {(slide.title || slide.subtitle || slide.ctaText) && (
              <div
                data-parallax-copy
                className="hero-rise absolute inset-x-0 bottom-0 z-20 flex flex-col items-start bg-gradient-to-t from-black/55 via-black/20 to-transparent px-4 pb-14 pt-20 text-left pointer-events-none sm:px-8 sm:pb-16 lg:px-10 lg:pb-18"
              >
                {slide.title && (
                  <h2 className="font-heading text-[18px] font-normal uppercase leading-[1.15] tracking-normal text-white drop-shadow-md sm:text-[22px] lg:text-[28px]">
                    {slide.title}
                  </h2>
                )}
                {slide.subtitle && (
                  <p className="mt-1.5 max-w-[34rem] text-[12px] font-normal leading-[1.4] text-white/90 drop-shadow-sm sm:mt-2 sm:text-[14px]">
                    {slide.subtitle}
                  </p>
                )}

                {slide.ctaText && (
                  <Link
                    href={!slide.ctaLink || slide.ctaLink.replace(/\/$/, "") === "/collections" ? "/shop" : slide.ctaLink}
                    className="pointer-events-auto mt-3 inline-block cursor-pointer text-[12px] font-medium uppercase leading-none tracking-[0.04em] text-white underline underline-offset-[5px] transition-opacity hover:opacity-75 sm:mt-4 sm:text-[13px]"
                  >
                    Shop Now
                  </Link>
                )}
              </div>
            )}
          </div>
        )
      })}

      {activeHasVideo ? (
        <VideoSoundButton soundOn={soundOn} onToggle={toggleSound} className="bottom-4 right-4 sm:bottom-6 sm:right-6" />
      ) : null}

      {/* Slide indicator bars (same style as the product-card photo bars) */}
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 sm:bottom-5 z-30 flex items-center justify-center drop-shadow-[0_0_2px_rgba(0,0,0,0.6)]">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === activeSlide ? "true" : undefined}
              className="group/ind flex cursor-pointer items-center justify-center px-1 py-2"
            >
              <span
                className={cn(
                  "block h-[3px] w-8 transition-colors duration-200 lg:w-10",
                  idx === activeSlide ? "bg-white" : "bg-white/70 group-hover/ind:bg-white",
                )}
              />
            </button>
          ))}
        </div>
      )}

      {/* Screen-reader anchors preserved */}
      <span id="women" className="sr-only">
        Women
      </span>
      <span id="men" className="sr-only">
        Men
      </span>
      <span id="contact" className="sr-only">
        Contact Us
      </span>
      <span id="collections" className="sr-only">
        Collection
      </span>
    </section>
  )
}
