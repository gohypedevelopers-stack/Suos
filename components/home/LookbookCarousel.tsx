"use client"

import Image from "next/image"
import { useEffect, useRef } from "react"

import { SoundVideo } from "@/components/SoundVideo"
import { isVideoMedia } from "@/lib/banner-media"
import type { LookbookSlideContent } from "@/lib/site-content"
import { useSiteContent } from "@/lib/site-content-context"

const LOOKBOOK_COUNT = 6

function LookbookMedia({ src, alt, sizes, objectPosition, className }: { src: string; alt: string; sizes: string; objectPosition: string; className?: string }) {
  if (isVideoMedia(src)) {
    return (
      <SoundVideo
        src={src}
        preload="metadata"
        ariaLabel={alt}
        className={`absolute inset-0 h-full w-full object-cover ${className ?? ""}`}
        style={{ objectPosition }}
        soundButtonClassName="bottom-2 right-2 size-7 sm:bottom-2 sm:right-2 sm:size-7"
      />
    )
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={`object-cover ${className ?? ""}`}
      style={{ objectPosition }}
    />
  )
}

function LookbookCard({ slide }: { slide: LookbookSlideContent }) {
  const objectPosition = slide.objectPosition || "center"
  const mobileObjectPosition = slide.mobileObjectPosition || objectPosition
  const hasMobile = !!slide.mobileImage

  return (
    <article data-reveal="zoom" data-parallax className="relative aspect-[7/11] overflow-hidden bg-[#e6e8eb]">
      {hasMobile ? (
        <>
          <div className="absolute inset-0 block sm:hidden">
            <LookbookMedia src={slide.mobileImage!} alt={slide.alt} sizes="40vw" objectPosition={mobileObjectPosition} />
          </div>
          <div className="absolute inset-0 hidden sm:block">
            <LookbookMedia src={slide.image} alt={slide.alt} sizes="(max-width: 1023px) 26vw, 16vw" objectPosition={objectPosition} />
          </div>
        </>
      ) : (
        <LookbookMedia src={slide.image} alt={slide.alt} sizes="(max-width: 1023px) 33vw, 16vw" objectPosition={objectPosition} />
      )}
    </article>
  )
}

/** Auto-scroll speed in px per millisecond (~36px a second). */
const AUTO_SPEED = 0.036
/** After a manual swipe / drag, wait this long before auto-scrolling again. */
const RESUME_AFTER_MS = 1800

/**
 * Lookbook reels: one row on every screen size that scrolls by itself in a
 * seamless loop. It pauses while hovered and can be scrolled by hand (touch
 * swipe, trackpad, or click-and-drag); auto-scroll picks up again from there.
 * The clips are rendered twice so the loop never shows a gap.
 */
export function LookbookCarousel() {
  const { lookbook } = useSiteContent()
  const slides = lookbook.slides.slice(0, LOOKBOOK_COUNT)
  const viewportRef = useRef<HTMLDivElement>(null)
  const secondCopyRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef(false)
  const pausedUntilRef = useRef(0)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  useEffect(() => {
    const el = viewportRef.current
    if (!el || slides.length === 0) return
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let frame = 0
    let last = performance.now()
    let position = el.scrollLeft
    // scrollLeft is rounded by the browser, so the exact position is kept here.
    let lastSet = el.scrollLeft

    const loopWidth = () => secondCopyRef.current?.offsetLeft ?? 0
    const pauseForManual = () => {
      pausedUntilRef.current = performance.now() + RESUME_AFTER_MS
    }

    // Keep the loop seamless in both directions.
    const wrap = () => {
      const width = loopWidth()
      if (!width) return
      if (el.scrollLeft >= width) el.scrollLeft -= width
      else if (el.scrollLeft <= 0) el.scrollLeft += width
      position = el.scrollLeft
      lastSet = el.scrollLeft
    }

    const tick = (time: number) => {
      const elapsed = Math.min(time - last, 64)
      last = time
      const paused = reduceMotion || hoverRef.current || drag.current !== null || time < pausedUntilRef.current
      if (!paused && loopWidth()) {
        position += AUTO_SPEED * elapsed
        if (position >= loopWidth()) position -= loopWidth()
        el.scrollLeft = position
        lastSet = el.scrollLeft
      }
      frame = requestAnimationFrame(tick)
    }

    const onScroll = () => {
      // A jump we didn't make is the visitor scrolling by hand.
      if (Math.abs(el.scrollLeft - lastSet) > 1) {
        pauseForManual()
        wrap()
      }
    }

    // Sideways trackpad swipes scroll the row (and aren't taken by the page's
    // smooth scrolling); up/down scrolling still scrolls the page.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      event.stopPropagation()
      el.scrollLeft += event.deltaX
      pauseForManual()
    }

    el.addEventListener("scroll", onScroll, { passive: true })
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("touchstart", pauseForManual, { passive: true })
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener("scroll", onScroll)
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("touchstart", pauseForManual)
    }
  }, [slides.length])

  if (slides.length === 0) return null

  const cardClass = "w-[40vw] shrink-0 sm:w-[26vw] lg:w-[15.5vw]"

  return (
    <section className="w-full bg-white py-10 text-black">
      <h2 className="sr-only">Lookbook</h2>
      <div
        ref={viewportRef}
        role="region"
        aria-label="Lookbook"
        className="cursor-grab overflow-x-auto overscroll-x-contain px-3 [scrollbar-width:none] active:cursor-grabbing sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") hoverRef.current = true
        }}
        onPointerLeave={() => {
          hoverRef.current = false
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !viewportRef.current) return
          drag.current = { x: e.clientX, left: viewportRef.current.scrollLeft, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          const el = viewportRef.current
          if (!d || !el) return
          const dx = e.clientX - d.x
          if (!d.moved && Math.abs(dx) < 5) return
          if (!d.moved) {
            d.moved = true
            el.setPointerCapture(e.pointerId)
          }
          el.scrollLeft = d.left - dx
        }}
        onPointerUp={() => {
          pausedUntilRef.current = performance.now() + RESUME_AFTER_MS
          // Let the click that ends a drag through only if it wasn't a drag.
          setTimeout(() => (drag.current = null), 0)
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault()
            e.stopPropagation()
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {/* relative: the second copy's offsetLeft (the loop length) is measured from here. */}
        <div className="dim-siblings relative flex w-max gap-0.5 sm:gap-1">
          {slides.map((slide) => (
            <div key={slide.id} className={cardClass}>
              <LookbookCard slide={slide} />
            </div>
          ))}
          {/* Second copy: makes the loop seamless; hidden from screen readers. */}
          {slides.map((slide, index) => (
            <div
              key={`${slide.id}-copy`}
              ref={index === 0 ? secondCopyRef : undefined}
              aria-hidden="true"
              className={cardClass}
            >
              <LookbookCard slide={slide} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
