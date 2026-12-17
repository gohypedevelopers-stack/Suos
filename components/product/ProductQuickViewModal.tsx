"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowDown, Star, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { ButtonHTMLAttributes, UIEvent } from "react"

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import type { ProductDetail, ProductCard } from "@/components/product/productData"
import { SizeChartModal } from "@/components/product/SizeChartModal"
import { useCart } from "@/lib/cart-context"

type ProductQuickViewModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: ProductDetail
  gallery: string[]
  initialImageIndex?: number
}

function QuickViewColorSwatches({
  colors,
  selectedColor,
  onSelectColor,
}: {
  colors: ProductDetail["colors"]
  selectedColor: string
  onSelectColor: (colorName: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {colors.map((color) => {
        const isSelected = color.name === selectedColor

        return (
          <button
            key={color.name}
            type="button"
            aria-pressed={isSelected}
            aria-label={`Select ${color.name}`}
            onClick={() => onSelectColor(color.name)}
            className={cn(
              "flex h-[40px] w-[75px] cursor-pointer items-stretch justify-stretch bg-white transition-[box-shadow] duration-200 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/45",
              isSelected
                ? "border-[2px] border-black p-[4px]"
                : "border-0 p-0"
            )}
          >
            <span
              className="block h-full w-full"
              style={{ backgroundColor: color.value }}
            />
          </button>
        )
      })}
    </div>
  )
}

function QuickViewSizeButton({
  active,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-[34px] cursor-pointer items-center justify-center border text-[13px] font-normal leading-none tracking-[0.02em] transition-[background-color,border-color,color,transform,font-weight] duration-200 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/45",
        active
          ? "border-black bg-[#ededed] font-[500] text-black"
          : "border-black/10 bg-white text-black hover:border-black hover:bg-black/[0.04]",
        "min-w-[56px] px-3"
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function ProductQuickViewModal({
  open,
  onOpenChange,
  product,
  gallery,
  initialImageIndex = 0,
}: ProductQuickViewModalProps) {
  const [activeImageIndex] = useState(() =>
    Math.min(initialImageIndex, Math.max(gallery.length - 1, 0))
  )
  const [activeSlide, setActiveSlide] = useState(0)
  const galleryRef = useRef<HTMLDivElement>(null)
  const [selectedColor, setSelectedColor] = useState(product.colorName)
  const [selectedSize, setSelectedSize] = useState(
    product.sizes[1] ?? product.sizes[0] ?? ""
  )
  const { addToCart, setIsCartOpen } = useCart()

  const handleAddToCart = () => {
    const sizeToAdd = selectedSize || product.sizes[0] || "M"
    const productCard: ProductCard = {
      id: product.id || product.slug,
      title: product.title || "WASHED BLACK STRAIGHT FIT DENIM",
      slug: product.slug,
      image: galleryImages[0] || product.gallery[0]?.src || "/images/products/product1.png",
      alt: product.title,
      sizes: product.sizes,
      swatches: product.colors.map((c) => c.value),
      gallery: galleryImages,
      price: product.price && product.price !== "N/A" ? product.price : "₹2,200",
    }
    addToCart(productCard, sizeToAdd)
    onOpenChange(false)
    setIsCartOpen(true)
  }

  useEffect(() => {
    if (!open) {
      return
    }

    const { body, documentElement } = document
    const previousBodyOverflow = body.style.overflow
    const previousHtmlOverflow = documentElement.style.overflow
    const previousBodyOverscrollBehavior = body.style.overscrollBehavior
    const previousHtmlOverscrollBehavior = documentElement.style.overscrollBehavior

    body.style.overflow = "hidden"
    documentElement.style.overflow = "hidden"
    body.style.overscrollBehavior = "none"
    documentElement.style.overscrollBehavior = "none"

    return () => {
      body.style.overflow = previousBodyOverflow
      documentElement.style.overflow = previousHtmlOverflow
      body.style.overscrollBehavior = previousBodyOverscrollBehavior
      documentElement.style.overscrollBehavior = previousHtmlOverscrollBehavior
    }
  }, [open])

  const galleryImages =
    gallery.length > 0 ? gallery : product.gallery.map((image) => image.src)

  const activeImage =
    galleryImages[activeImageIndex] ?? galleryImages[0] ?? product.gallery[0]?.src

  const scrollableGallery = [
    activeImage,
    ...galleryImages.filter((_, index) => index !== activeImageIndex),
  ].filter((image): image is string => Boolean(image))

  const handleGalleryScroll = (e: UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    const vertical = window.matchMedia("(min-width: 1024px)").matches
    const slideSize = vertical ? target.clientHeight : target.clientWidth
    if (slideSize > 0) {
      const newIndex = Math.round((vertical ? target.scrollTop : target.scrollLeft) / slideSize)
      if (newIndex !== activeSlide && newIndex >= 0 && newIndex < scrollableGallery.length) {
        setActiveSlide(newIndex)
      }
    }
  }

  const showNextImage = () => {
    const gallery = galleryRef.current
    if (!gallery) return
    const nextIndex = Math.min(
      Math.round(gallery.scrollTop / gallery.clientHeight) + 1,
      scrollableGallery.length - 1
    )
    gallery.scrollTo({
      top: nextIndex * gallery.clientHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/80 backdrop-blur-[1px]"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        className="group/quick-view !w-[94vw] sm:!w-[90vw] lg:!w-[860px] !max-w-none max-h-[92dvh] lg:h-[410px] overflow-hidden rounded-none border border-black/15 bg-white p-0 text-black shadow-2xl ring-0"
      >
        <DialogTitle className="sr-only">{product.title} quick view</DialogTitle>
        <DialogDescription className="sr-only">
          Quick view dialog for {product.title}
        </DialogDescription>

        <DialogClose asChild>
          <button
            type="button"
            aria-label="Close quick view"
            className="absolute right-2 top-2 z-50 inline-flex size-8 cursor-pointer items-center justify-center border-0 bg-transparent text-black shadow-none transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <X className="size-4 stroke-2" />
          </button>
        </DialogClose>

        {/* Desktop: each column scrolls when needed. Phones: the whole sheet scrolls. */}
        <div className="flex h-full min-h-0 max-h-[92dvh] flex-col overflow-y-auto lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6 lg:overflow-hidden">
          {/* Gallery: horizontal swipe on mobile, vertical stack on desktop */}
          <div className="relative w-full shrink-0 bg-white lg:h-full lg:overflow-hidden">
            <div
              ref={galleryRef}
              aria-label={`${product.title} image gallery`}
              onScroll={handleGalleryScroll}
              className="quick-view-gallery flex flex-row overflow-x-auto snap-x snap-mandatory scrollbar-none lg:h-full lg:flex-col lg:snap-y lg:overflow-y-auto lg:overscroll-contain"
              tabIndex={0}
            >
              {scrollableGallery.map((image, index) => (
                <figure
                  key={`${image}-${index}`}
                  className="relative aspect-[3/4] max-h-[380px] w-full shrink-0 snap-center overflow-hidden bg-[#f2f2f2] sm:max-h-[440px] lg:aspect-auto lg:h-full lg:max-h-none"
                >
                  <Image
                    src={image}
                    alt={`${product.title} view ${index + 1}`}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 1024px) 94vw, 320px"
                    className="object-cover object-center"
                  />
                </figure>
              ))}
            </div>

            {scrollableGallery.length > 1 && (
              <button
                type="button"
                aria-label="Show next product image"
                onClick={showNextImage}
                disabled={activeSlide >= scrollableGallery.length - 1}
                className="quick-view-next-image pointer-events-none absolute bottom-2 left-2 hidden size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/80 text-black opacity-0 transition-opacity duration-200 group-hover/quick-view:enabled:pointer-events-auto group-hover/quick-view:enabled:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:pointer-events-none disabled:opacity-0 lg:inline-flex"
              >
                <ArrowDown aria-hidden="true" className="size-5 stroke-[1.5]" />
              </button>
            )}

            {/* Mobile swipe pagination dots */}
            {scrollableGallery.length > 1 && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 backdrop-blur-sm lg:hidden">
                {scrollableGallery.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === activeSlide ? "w-4 bg-white" : "w-1.5 bg-white/50"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Details, laid out like the product page (no long description). */}
          <div className="quick-view-details min-h-0 flex-1 px-4 py-4 sm:p-5 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:py-5 lg:pl-0 lg:pr-10">
            <div className="w-full space-y-4">
              <div>
                {product.editLabel ? (
                  <p className="text-[12px] uppercase leading-[1.4] text-ink-400">{product.editLabel}</p>
                ) : null}
                <h2 className="mt-1.5 font-heading text-[20px] font-normal uppercase leading-[1.15] tracking-normal text-ink-800 sm:text-[22px]">
                  {product.title}
                </h2>
                {product.subtitle ? (
                  <p className="mt-2 line-clamp-2 text-[14px] leading-[1.4] text-ink-600">{product.subtitle}</p>
                ) : product.description ? (
                  <p className="mt-2 line-clamp-2 text-[14px] leading-[1.4] text-ink-600">{product.description}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  {product.originalPrice ? (
                    <span className="text-[16px] text-ink-600 line-through">{product.originalPrice}</span>
                  ) : null}
                  <span className="text-[20px] font-medium text-ink-900">{product.price}</span>
                </div>
                {product.sold ? (
                  <div className="flex items-center gap-2 text-[14px]">
                    <span className="text-ink-600">{product.sold}</span>
                    {product.rating ? (
                      <>
                        <span className="text-black/25">|</span>
                        <span className="inline-flex items-center gap-1 text-ink-900">
                          <Star className="size-4 fill-[#f2a33c] text-[#f2a33c]" />
                          {product.rating}
                        </span>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <section className="space-y-2.5">
                <p className="text-[15px] text-ink-400">
                  Colour: <span className="text-ink-900">{selectedColor}</span>
                </p>
                {product.colors.length > 1 ? (
                  <QuickViewColorSwatches
                    colors={product.colors}
                    selectedColor={selectedColor}
                    onSelectColor={setSelectedColor}
                  />
                ) : null}
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[15px] text-ink-400">
                    Size: <span className="text-ink-900">{selectedSize}</span>
                  </p>
                  <SizeChartModal fitType={product.fitType} image={product.gallery[0]}>
                    <button
                      type="button"
                      className="cursor-pointer text-[13px] leading-none text-ink-650 underline underline-offset-[4px] transition-colors hover:text-black"
                    >
                      Discover your Size
                    </button>
                  </SizeChartModal>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <QuickViewSizeButton
                      key={size}
                      active={selectedSize === size}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </QuickViewSizeButton>
                  ))}
                </div>

                {product.modelInfo ? (
                  <p className="text-[13px] leading-[1.4] text-ink-600">{product.modelInfo}</p>
                ) : null}
              </section>

              <div>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="btn-sweep flex h-12 w-full cursor-pointer items-center justify-center border border-black text-[15px] font-medium uppercase tracking-[0.01em] text-black active:scale-[0.99]"
                >
                  Add To Cart
                </button>

                <div className="mt-3 text-center">
                  <Link
                    href={`/products/${product.slug}`}
                    onClick={() => onOpenChange(false)}
                    className="group inline-flex flex-col items-center pb-0.5 text-[12px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-black/60 transition-colors duration-200 hover:text-black focus-visible:text-black"
                  >
                    <span>View Full Details</span>
                    <span
                      aria-hidden="true"
                      className="mt-[2px] h-px w-full origin-left scale-x-0 bg-black transition-transform duration-200 group-hover:scale-x-100 group-focus-visible:scale-x-100"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
