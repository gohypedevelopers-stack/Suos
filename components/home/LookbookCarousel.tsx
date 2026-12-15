"use client"

import Image from "next/image"
import { useRef } from "react"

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
    <article data-reveal="up" className="relative aspect-[7/11] overflow-hidden bg-[#e6e8eb]">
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

/** A stationary lookbook row with manual swipe and drag on smaller screens. */
export function LookbookCarousel() {
  const { lookbook } = useSiteContent()
  const slides = lookbook.slides.slice(0, LOOKBOOK_COUNT)
  const viewportRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  if (slides.length === 0) return null

  const cardClass = "w-[40vw] shrink-0 sm:w-[26vw] lg:w-auto lg:min-w-0 lg:flex-1"

  return (
    <section className="w-full bg-white py-10 text-black">
      <h2 className="sr-only">Lookbook</h2>
      <div
        ref={viewportRef}
        role="region"
        aria-label="Lookbook"
        className="cursor-grab lg:cursor-auto overflow-x-auto overscroll-x-contain px-3 [scrollbar-width:none] active:cursor-grabbing sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0 || !viewportRef.current) return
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
        <div data-reveal-children="up" className="dim-siblings relative flex w-max gap-0.5 sm:gap-1 lg:w-full">
          {slides.map((slide) => (
            <div key={slide.id} className={cardClass}>
              <LookbookCard slide={slide} />
            </div>
          ))}

        </div>
      </div>
    </section>
  )
}
