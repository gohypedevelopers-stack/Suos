"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

import type { ProductImage } from "@/components/product/productData"

const LENS_SIZE = 200
const LENS_ZOOM = 2.5
const BASE_IMAGE_SIZES = "(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 30vw"

const subscribeNoop = () => () => {}

function imageStyle(image: ProductImage) {
  return image.objectPosition ? { objectPosition: image.objectPosition } : undefined
}

/**
 * Desktop photo with a round magnifier that follows the mouse. The lens shows
 * a 2.5× copy of the already-loaded photo immediately (no blank circle) and
 * upgrades in place once the original file has downloaded and decoded.
 * Mouse only; touch and pen never show it.
 */
function MagnifiedFigure({
  image,
  index,
  onOpen,
}: {
  image: ProductImage
  index: number
  onOpen: () => void
}) {
  const figureRef = useRef<HTMLElement>(null)
  const baseImgRef = useRef<HTMLImageElement>(null)
  const lensRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef<HTMLDivElement>(null)
  const zoomSizeRef = useRef({ w: 0, h: 0 })
  const pointerRef = useRef<{ x: number; y: number } | null>(null)
  const rafRef = useRef<number | null>(null)
  const hoveredRef = useRef(false)
  const hiResStartedRef = useRef(false)
  const mountedRef = useRef(true)

  // Mount the cached duplicate only after the base image loads so below-the-fold
  // images stay lazy, yet hovering shows a zoomed view with zero delay.
  const [baseReady, setBaseReady] = useState(false)
  const [hiResReady, setHiResReady] = useState(false)
  const baseReadyRef = useRef(false)

  const applyLensFrame = useCallback(() => {
    rafRef.current = null
    if (!hoveredRef.current || !baseReadyRef.current) return
    const figure = figureRef.current
    const lens = lensRef.current
    const zoom = zoomRef.current
    const pointer = pointerRef.current
    if (!figure || !lens || !zoom || !pointer) return

    const rect = figure.getBoundingClientRect()
    const x = pointer.x - rect.left
    const y = pointer.y - rect.top
    const half = LENS_SIZE / 2

    if (zoomSizeRef.current.w !== rect.width || zoomSizeRef.current.h !== rect.height) {
      zoomSizeRef.current = { w: rect.width, h: rect.height }
      zoom.style.width = `${rect.width * LENS_ZOOM}px`
      zoom.style.height = `${rect.height * LENS_ZOOM}px`
    }

    lens.style.opacity = "1"
    lens.style.transform = `translate3d(${x - half}px, ${y - half}px, 0)`
    zoom.style.transform = `translate3d(${half - x * LENS_ZOOM}px, ${half - y * LENS_ZOOM}px, 0)`
  }, [])

  const scheduleLensFrame = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(applyLensFrame)
    }
  }, [applyLensFrame])

  const markBaseReady = useCallback(() => {
    if (baseReadyRef.current) return
    baseReadyRef.current = true
    const figure = figureRef.current
    const zoom = zoomRef.current
    if (figure && zoom) {
      const rect = figure.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        zoomSizeRef.current = { w: rect.width, h: rect.height }
        zoom.style.width = `${rect.width * LENS_ZOOM}px`
        zoom.style.height = `${rect.height * LENS_ZOOM}px`
      }
    }
    setBaseReady(true)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    const baseImg = baseImgRef.current
    if (baseImg?.complete && baseImg.naturalWidth > 0) {
      markBaseReady()
    }
    return () => {
      mountedRef.current = false
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [markBaseReady])

  useEffect(() => {
    if (baseReady && hoveredRef.current) {
      scheduleLensFrame()
    }
  }, [baseReady, scheduleLensFrame])

  const preloadHiRes = useCallback(() => {
    if (hiResStartedRef.current) return
    hiResStartedRef.current = true

    const resolvedOriginal = new URL(image.src, window.location.href).href
    if (baseImgRef.current?.currentSrc === resolvedOriginal) return

    const hiRes = new window.Image()
    hiRes.decoding = "async"
    hiRes.src = image.src

    const reveal = () => {
      if (mountedRef.current) setHiResReady(true)
    }

    if (typeof hiRes.decode === "function") {
      hiRes.decode().then(reveal, () => {
        if (hiRes.complete && hiRes.naturalWidth > 0) reveal()
      })
    } else {
      hiRes.onload = reveal
    }
  }, [image.src])

  const moveLens = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return
    hoveredRef.current = true
    pointerRef.current = { x: event.clientX, y: event.clientY }
    preloadHiRes()
    scheduleLensFrame()
  }

  const hideLens = () => {
    hoveredRef.current = false
    pointerRef.current = null
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (lensRef.current) lensRef.current.style.opacity = "0"
  }

  return (
    <figure
      ref={figureRef}
      onPointerMove={moveLens}
      onPointerEnter={moveLens}
      onPointerLeave={hideLens}
      className="relative aspect-[13/18] cursor-zoom-in overflow-hidden bg-white"
    >
      <Image
        ref={baseImgRef}
        src={image.src}
        alt={image.alt}
        fill
        priority={index < 2}
        sizes={BASE_IMAGE_SIZES}
        quality={100}
        onLoad={markBaseReady}
        style={imageStyle(image)}
        className="object-cover"
      />
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View image ${index + 1} full screen`}
        className="absolute inset-0 z-[1] cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black"
      />
      {/* Magnifier lens */}
      <div
        ref={lensRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-[2] overflow-hidden rounded-full border-2 border-white bg-white opacity-0 shadow-[0_6px_24px_rgba(0,0,0,0.25)] transition-opacity duration-150 will-change-transform"
        style={{ width: LENS_SIZE, height: LENS_SIZE }}
      >
        <div
          ref={zoomRef}
          className="absolute left-0 top-0 h-full w-full will-change-transform"
        >
          {baseReady ? (
            <Image
              src={image.src}
              alt=""
              fill
              sizes={BASE_IMAGE_SIZES}
              quality={100}
              loading="eager"
              decoding="sync"
              style={imageStyle(image)}
              className="object-cover"
            />
          ) : null}
          {hiResReady ? (
            <Image
              src={image.src}
              alt=""
              fill
              unoptimized
              loading="eager"
              decoding="sync"
              style={imageStyle(image)}
              className="object-cover"
            />
          ) : null}
        </div>
      </div>
    </figure>
  )
}

/** Full-screen viewer: whole photos (no crop), arrows, keyboard and swipe. */
function Lightbox({
  images,
  startIndex,
  onClose,
}: {
  images: ProductImage[]
  startIndex: number
  onClose: () => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [index, setIndex] = useState(startIndex)

  const goTo = useCallback(
    (next: number, smooth = true) => {
      const track = trackRef.current
      if (!track) return
      const clamped = Math.max(0, Math.min(images.length - 1, next))
      track.scrollTo({ left: clamped * track.clientWidth, behavior: smooth ? "smooth" : "instant" })
    },
    [images.length],
  )

  // Open on the clicked photo, lock the page behind, and restore focus on close.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    goTo(startIndex, false)
    closeRef.current?.focus()

    const html = document.documentElement
    const previousOverflow = html.style.overflow
    html.style.overflow = "hidden"
    // Also pauses the site's smooth scrolling (components/SmoothMotion.tsx).
    const setLock = !document.body.hasAttribute("data-scroll-locked")
    if (setLock) document.body.setAttribute("data-scroll-locked", "1")

    return () => {
      html.style.overflow = previousOverflow
      if (setLock) document.body.removeAttribute("data-scroll-locked")
      previousFocus?.focus?.()
    }
  }, [goTo, startIndex])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
      else if (event.key === "ArrowRight") goTo(index + 1)
      else if (event.key === "ArrowLeft") goTo(index - 1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [goTo, index, onClose])

  const arrowClass =
    "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-black shadow-md transition hover:bg-white disabled:pointer-events-none disabled:opacity-0 md:flex"

  return (
    <div role="dialog" aria-modal="true" aria-label="Product images" className="fixed inset-0 z-[10000] flex flex-col bg-white text-black">
      <div className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-6">
        <span aria-live="polite" className="text-[13px] tabular-nums text-black/70">
          {index + 1} / {images.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close full screen"
          className="grid size-10 cursor-pointer place-items-center rounded-full transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-black"
        >
          <X className="size-6 stroke-[1.5]" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={trackRef}
          onScroll={(event) => {
            const track = event.currentTarget
            if (track.clientWidth > 0) setIndex(Math.round(track.scrollLeft / track.clientWidth))
          }}
          className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain scrollbar-none"
        >
          {images.map((image, i) => (
            <div key={`${image.src}-${i}`} className="relative h-full w-full min-w-full shrink-0 snap-center">
              <Image
                src={image.src}
                alt={image.alt || `Product image ${i + 1}`}
                fill
                unoptimized
                priority={i === startIndex}
                className="object-contain"
              />
            </div>
          ))}
        </div>
        {images.length > 1 ? (
          <>
            <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous image" className={`${arrowClass} left-4`}>
              <ChevronLeft className="size-6 stroke-[1.5]" />
            </button>
            <button type="button" onClick={() => goTo(index + 1)} disabled={index === images.length - 1} aria-label="Next image" className={`${arrowClass} right-4`}>
              <ChevronRight className="size-6 stroke-[1.5]" />
            </button>
          </>
        ) : null}
      </div>
      <div className="h-6 shrink-0 sm:h-8" />
    </div>
  )
}

export function ProductGallery({
  images,
}: {
  images: ProductImage[]
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false)
  const closeLightbox = useCallback(() => setLightboxIndex(null), [])

  const handleScroll = () => {
    if (!scrollRef.current) return
    const { scrollLeft, clientWidth } = scrollRef.current
    if (clientWidth > 0) {
      const index = Math.round(scrollLeft / clientWidth)
      setActiveIndex(index)
    }
  }

  return (
    // Mobile: bleeds past the page's side padding (px-4, sm:px-6) so the photo runs edge to edge.
    <div className="w-full min-w-0 overflow-hidden max-sm:-mx-4 max-md:w-auto sm:max-md:-mx-6">
      {/* Mobile Swipeable Gallery (< md) */}
      <div className="relative block w-full min-w-0 overflow-hidden md:hidden">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex w-full min-w-0 snap-x snap-mandatory overflow-x-auto scrollbar-none [scroll-behavior:smooth]"
        >
          {images.map((image, index) => (
            <figure
              key={`mobile-${image.src}-${index}`}
              // 3:4 like the product photos, so the whole photo shows (no crop).
              className="relative aspect-[3/4] w-full min-w-full shrink-0 snap-center overflow-hidden bg-white"
            >
              <Image
                src={image.src}
                alt={image.alt || `Product image ${index + 1}`}
                fill
                priority={index === 0}
                sizes="100vw"
                quality={100}
                style={imageStyle(image)}
                className="object-cover"
              />
              {/* A tap (not a swipe) opens the photo full screen. */}
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                aria-label={`View image ${index + 1} full screen`}
                className="absolute inset-0 z-[1]"
              />
            </figure>
          ))}
        </div>

        {/* Counter pill (mobile design: "1/6", bottom right of the photo) */}
        {images.length > 1 && (
          <div className="pointer-events-none absolute bottom-[14px] right-3 z-10">
            <span
              aria-live="polite"
              className="inline-flex h-6 min-w-[38px] items-center justify-center rounded-full bg-white/85 px-2.5 text-[11px] font-medium leading-none tabular-nums text-black backdrop-blur-sm"
            >
              {activeIndex + 1}/{images.length}
            </span>
          </div>
        )}

        {/* Progress line under the photo: the dark segment marks the current slide. */}
        {images.length > 1 && (
          <div aria-hidden="true" className="relative h-[2px] w-full bg-black/10">
            <span
              className="absolute inset-y-0 left-0 bg-black transition-transform duration-300 ease-out"
              style={{
                width: `${100 / images.length}%`,
                transform: `translateX(${Math.min(activeIndex, images.length - 1) * 100}%)`,
              }}
            />
          </div>
        )}
      </div>

      {/* Desktop 2-Column Grid (>= md): hover to magnify, click for full screen */}
      <div className="hidden md:grid md:grid-cols-2 gap-1">
        {images.map((image, index) => (
          <MagnifiedFigure
            key={`desktop-${image.src}-${index}`}
            image={image}
            index={index}
            onOpen={() => setLightboxIndex(index)}
          />
        ))}
      </div>

      {/* Portalled so the sticky/clipped page sections can't trap it. */}
      {isClient && lightboxIndex !== null
        ? createPortal(<Lightbox images={images} startIndex={lightboxIndex} onClose={closeLightbox} />, document.body)
        : null}
    </div>
  )
}
