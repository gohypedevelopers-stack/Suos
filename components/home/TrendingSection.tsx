"use client"

import { sortSizes } from "@/lib/product-sizes"

import { useState, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { Heart } from "lucide-react"

import { cn } from "@/lib/utils"
import { CartIcon } from "@/components/icons/CartIcon"
import { CarouselArrow } from "@/components/CarouselArrow"
import { ProductQuickViewModal } from "@/components/product/ProductQuickViewModal"
import { useWishlist } from "@/lib/wishlist-context"
import { useSiteContent } from "@/lib/site-content-context"
import { useCart } from "@/lib/cart-context"
import type { ProductDetail } from "@/components/product/productData"

export type ProductCard = {
  id: string
  title: string
  slug: string
  image: string
  alt: string
  badge?: string
  sizes: string[]
  swatches: string[]
  colorName?: string
  colors?: ProductDetail["colors"]
  gallery: string[]
  price: string | null
  compareAtPrice?: string | null
  description?: string | null
  category?: { name: string; slug: string } | null
  /** Short name set in the admin (e.g. "Faded Years"); preferred over the category for labels. */
  lineName?: string | null
  /** The product's real sizes (no placeholder sizes), for collection filters. */
  filterSizes?: string[]
  /** The product's colour names in capitals (e.g. "BLUE"), for collection filters. */
  filterColors?: string[]
}

/** Price, sale and subtitle text shown under a product card (also used by grid captions). */
export function productCardInfo(product: ProductCard) {
  const displayPrice = product.price && product.price !== "N/A" ? product.price : "₹2,200"
  const numPrice = parseInt(displayPrice.replace(/[^\d]/g, "") || "2200", 10)

  // Sale styling (struck-through price + SAVE %) only when a real compare-at
  // price above the selling price is set, as in the Figma cards.
  const numCompare = product.compareAtPrice
    ? parseInt(product.compareAtPrice.replace(/[^\d]/g, "") || "0", 10)
    : 0
  const isOnSale = numCompare > numPrice
  const comparePriceStr = isOnSale ? product.compareAtPrice : null
  const discountPercent = isOnSale
    ? Math.round(((numCompare - numPrice) / numCompare) * 100)
    : 0

  const subtitle = product.lineName || ""

  return { displayPrice, comparePriceStr, discountPercent, subtitle }
}

function cardToProductDetail(card: ProductCard): ProductDetail {
  const galleryImages = (card.gallery?.length ? card.gallery : [card.image]).map((src) => ({
    src,
    alt: card.alt || card.title,
    objectPosition: "center 36%",
  }))

  return {
    id: card.id,
    slug: card.slug,
    editLabel: card.category?.name?.toUpperCase() || "SUOS",
    title: card.title,
    breadcrumb: [
      { label: "Home", href: "/" },
      { label: "Jeans for Men", href: "/shop" },
      { label: card.lineName || card.title },
    ],
    originalPrice: card.compareAtPrice || null,
    price: card.price || "N/A",
    description: card.description || "",
    detailsBody: card.description || "",
    careNotes: [
      "Machine wash cold, inside out.",
      "Do not bleach or tumble dry.",
      "Hang dry to preserve the drape.",
      "Steam lightly to refresh the finish.",
    ],
    shippingNotes: [
      "Standard delivery in 2-4 business days.",
      "Free exchange within 14 days.",
      "Cash on delivery available on select pin codes.",
    ],
    colorName: card.colorName || card.colors?.[0]?.name || card.filterColors?.[0] || "Not specified",
    colors: card.colors ?? card.swatches.map((swatch, idx) => ({
      name: card.filterColors?.[idx] || card.colorName || "Not specified",
      value: swatch,
    })),
    sizes: card.sizes?.length ? card.sizes : ["28", "30", "32", "34", "36"],
    gallery: galleryImages,
    deliveryPerks: [
      { label: "Fast delivery", detail: "2-4 days", icon: "truck" },
      { label: "Easy exchange", detail: "14 days", icon: "exchange" },
      { label: "Secure checkout", detail: "COD available", icon: "shield" },
      { label: "Tracked shipping", detail: "Live updates", icon: "card" },
    ],
    completeLook: galleryImages.slice(0, 3),
    fitType: "regular",
  }
}

export function ProductCardView({
  product,
  expanded = false,
  variant = "default",
}: {
  product: ProductCard
  expanded?: boolean
  /**
   * "compact" is the You May Also Like card in Figma: line name (12px grey)
   * above a 13px name, and a 14px Medium price.
   */
  variant?: "default" | "compact"
}) {
  const isCompact = variant === "compact"
  const gallery = product.gallery?.length ? product.gallery : [product.image]
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const requestedImageIndex = useRef(0)
  const loadedImageIndices = useRef(new Set<number>())
  const [visitedImageIndices, setVisitedImageIndices] = useState(() => new Set([0]))
  const [isExpanded, setIsExpanded] = useState(expanded)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  // The bag icon was tapped before a size was chosen: show the sizes and ask.
  const [askForSize, setAskForSize] = useState(false)
  const [quickViewOpen, setQuickViewOpen] = useState(false)

  const { isInWishlist, toggleWishlist, setIsSidebarOpen } = useWishlist()
  const { addToCart, setIsCartOpen } = useCart()
  
  const isWished = isInWishlist(product.id)

  const changeImage = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < gallery.length) {
      requestedImageIndex.current = newIndex
      setVisitedImageIndices((visited) => visited.has(newIndex) ? visited : new Set([...visited, newIndex]))
      if (loadedImageIndices.current.has(newIndex)) setActiveImageIndex(newIndex)
    }
  }

  // Once the shopper uses the arrows, pause hover-scrubbing until the pointer
  // leaves the image so the arrow choice isn't immediately overridden.
  const arrowNavRef = useRef(false)

  const stepImage = (direction: 1 | -1, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (gallery.length <= 1) return
    arrowNavRef.current = true
    changeImage((activeImageIndex + direction + gallery.length) % gallery.length)
  }

  // Hover shows only the second image (the admin's "card hover image" is
  // placed second); the arrows still reach the rest.
  const { productPage } = useSiteContent()
  const handleMouseEnter = () => {
    if (!productPage.showSecondImageOnHover || gallery.length <= 1 || arrowNavRef.current) return
    changeImage(1)
  }

  const handleMouseLeave = () => {
    arrowNavRef.current = false
    changeImage(0)
  }

  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (gallery.length <= 1) return
    const touch = e.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || gallery.length <= 1) return
    const touch = e.changedTouches[0]
    const deltaX = touch.clientX - touchStartRef.current.x
    const deltaY = touch.clientY - touchStartRef.current.y
    touchStartRef.current = null

    // Require deliberate horizontal swipe of 30px that dominates vertical scroll
    if (Math.abs(deltaX) > 30 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      if (deltaX < 0) {
        // Swipe left -> next image
        changeImage((activeImageIndex + 1) % gallery.length)
      } else {
        // Swipe right -> previous image
        changeImage((activeImageIndex - 1 + gallery.length) % gallery.length)
      }
    }
  }


  const toggleExpand = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setIsExpanded((prev) => !prev)
  }

  const handleSelectSize = (size: string, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setSelectedSize(size)
    setAskForSize(false)
    const productToAdd: ProductCard = {
      ...product,
      title: product.title || "WASHED BLACK STRAIGHT FIT DENIM",
      price: displayPrice,
    }
    addToCart(productToAdd, size)
    setIsCartOpen(true)
  }

  const handleQuickView = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setQuickViewOpen(true)
  }

  const handleWishlistClick = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    toggleWishlist(product)
    if (!isWished) {
      setIsSidebarOpen(true)
    }
  }

  const handleCartClick = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    // Never pick a size for the shopper: with several sizes and none chosen,
    // open the size row and ask instead of adding the first one.
    const sizeToAdd = selectedSize ?? (sizesList.length === 1 ? sizesList[0] : null)
    if (!sizeToAdd && sizesList.length > 1) {
      setIsExpanded(true)
      setAskForSize(true)
      return
    }
    const productToAdd: ProductCard = {
      ...product,
      title: product.title || "WASHED BLACK STRAIGHT FIT DENIM",
      price: displayPrice,
    }
    addToCart(productToAdd, sizeToAdd ?? "")
    setIsCartOpen(true)
  }

  const { displayPrice, comparePriceStr, discountPercent, subtitle } = productCardInfo(product)

  const sizesList = sortSizes(product.sizes || [])

  return (
    <article
      data-reveal="up"
      className={cn(
        // No outline on hover/expand (client + updated Figma); no inner padding, so cards sit closer.
        "group relative flex flex-col bg-white text-black pb-2 sm:pb-2.5 hover:z-10",
        isExpanded && "z-10"
      )}
    >
      <div
        data-row-media
        data-card-zoom
        className={cn(
          "relative w-full overflow-hidden bg-white touch-pan-y select-none",
          // Compact on phones: Figma's 150×195 card image.
          isCompact ? "aspect-[150/195] sm:aspect-[234/342]" : "aspect-[3/4] sm:aspect-[3/4]"
        )}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {gallery.length > 0 ? (
          gallery.map((imgSrc, idx) => {
            // Preload the hover photo after the first photo loads. Other photos
            // mount on demand; keep the current photo until its replacement loads.
            if (!visitedImageIndices.has(idx)) return null
            const isActive = idx === activeImageIndex

            return (
              <Image
                key={`${product.id}-${idx}`}
                src={imgSrc}
                alt={product.lineName ? `${product.lineName} by SUOS, ${product.title.toLowerCase()}` : product.alt || product.title}
                fill
                sizes="(max-width: 1023px) 50vw, 25vw"
                quality={90}
                onLoad={() => {
                  loadedImageIndices.current.add(idx)
                  if (requestedImageIndex.current === idx) setActiveImageIndex(idx)
                  if (idx === 0 && productPage.showSecondImageOnHover && gallery.length > 1 && window.matchMedia("(hover: hover)").matches) {
                    setVisitedImageIndices((visited) => visited.has(1) ? visited : new Set([...visited, 1]))
                  }
                }}
                className={cn(
                  "card-photo object-cover object-center md:group-hover:scale-[1.025]",
                  isActive ? "is-active z-10" : "z-0 pointer-events-none"
                )}
                loading="lazy"
              />
            )
          })
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-neutral-900">
            <span className="text-xs uppercase text-neutral-400">No Image</span>
          </div>
        )}

        {/* Link to product detail page */}
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.title}`}
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
        />

        {/* Badge at Top-Left (Smaller and corner-aligned on mobile) */}
        <div
          className={cn(
            "pointer-events-none absolute left-1.5 top-1.5 sm:left-2.5 sm:top-2.5 z-20 md:block",
            !product.badge ? "!hidden" : isCompact ? "block" : "hidden"
          )}
        >
          <span
            className={cn(
              "inline-block bg-black font-normal uppercase tracking-normal text-white leading-none shadow-xs",
              isCompact
                ? "px-2 py-1 text-[7px] sm:py-1.5 sm:text-[10px]"
                : "px-1.5 py-1 text-[11px] sm:px-2 sm:py-[5px] sm:text-[12px]"
            )}
          >
            {product.badge}
          </span>
        </div>

        {/* Wishlist Button at Top-Right */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label="Toggle wishlist"
          title={isWished ? "Remove from wishlist" : "Add to wishlist"}
          className={cn(
            "pointer-events-auto absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5 z-20 size-6 sm:size-8 items-center justify-center text-white transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer",
            // Figma's compact phone card has no heart.
            isCompact ? "hidden md:flex" : "flex"
          )}
        >
          <Heart
            className={cn(
              "size-3.5 sm:size-[18px] transition-colors drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]",
              isWished ? "fill-white stroke-white" : "fill-transparent stroke-white"
            )}
            strokeWidth={1.6}
          />
        </button>

        {/* Expand / Collapse Button (+ / -) in Bottom-Right Corner of Image - Mobile only */}
        <button
          type="button"
          aria-label={isExpanded ? "Collapse details" : "Expand size options"}
          onClick={toggleExpand}
          className={cn(
            "pointer-events-auto absolute z-20 items-center justify-center shadow-xs transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer",
            // Compact on phones: Figma's small black "+" in the image corner.
            isCompact
              ? "bottom-1 right-1 flex size-3.5 bg-black text-white md:hidden [&_svg]:size-2.5"
              : "bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 hidden size-[22px] sm:size-6 bg-white text-black"
          )}
        >
          <div className="relative size-3 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn(
                "size-3 transition-transform duration-300 ease-out",
                isExpanded ? "rotate-180" : "rotate-0"
              )}
            >
              {/* Horizontal line (stays in place as the minus bar) */}
              <line x1="5" y1="12" x2="19" y2="12" />
              {/* Vertical line (rotates and collapses height to morph + into -) */}
              <line
                x1="12"
                y1="5"
                x2="12"
                y2="19"
                className={cn(
                  "origin-center transition-all duration-300 ease-out",
                  isExpanded
                    ? "scale-y-0 opacity-0 rotate-90"
                    : "scale-y-100 opacity-100 rotate-0"
                )}
              />
            </svg>
          </div>
        </button>

        {/* Desktop Hover Quick View Button */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-7 z-20 hidden md:flex items-center justify-center px-2 transition-[opacity,transform] duration-200 ease-out opacity-0 translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-hover:pointer-events-auto"
        >
          <button
            type="button"
            onClick={handleQuickView}
            className="bg-black px-4 py-2 text-[12px] font-normal uppercase leading-none tracking-[0.01em] text-white hover:bg-neutral-900 transition-colors cursor-pointer whitespace-nowrap shadow-md"
          >
            QUICK VIEW
          </button>
        </div>

        {/* Mobile Expanded Quick View Button */}
        {isExpanded && (
          <div className="pointer-events-auto absolute inset-x-0 bottom-6.5 z-20 hidden items-center justify-center px-2">
            <button
              type="button"
              onClick={handleQuickView}
              className="bg-black px-4 py-2 text-[11px] font-normal uppercase leading-none tracking-[0.01em] text-white hover:bg-neutral-900 transition-colors cursor-pointer whitespace-nowrap shadow-md"
            >
              QUICK VIEW
            </button>
          </div>
        )}

        {/* Previous / next image arrows (always on touch, on hover for desktop) */}
        {gallery.length > 1 && (
          <>
            <CarouselArrow
              direction="prev"
              onClick={(e) => stepImage(-1, e)}
              onMouseMove={(e) => e.stopPropagation()}
              aria-label={`Previous image of ${product.title}`}
              size="sm"
              className={cn("pointer-events-auto absolute top-1/2 -translate-y-1/2 md:left-2 md:flex md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100", isCompact ? "left-0 flex max-md:[&_svg]:size-3.5" : "left-2 hidden")}
            />
            <CarouselArrow
              direction="next"
              onClick={(e) => stepImage(1, e)}
              onMouseMove={(e) => e.stopPropagation()}
              aria-label={`Next image of ${product.title}`}
              size="sm"
              className={cn("pointer-events-auto absolute top-1/2 -translate-y-1/2 md:right-2 md:flex md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100", isCompact ? "right-0 flex max-md:[&_svg]:size-3.5" : "right-2 hidden")}
            />
          </>
        )}

      </div>

      {/* Info Area Below Image: inset like the badge on the photo (6px / 10px). */}
      {/* Compact on phones (Figma "More from"): 8px inset, 8px line name, 2-line 10px name, no cart/SAVE. */}
      <div
        className={cn(
          "mt-2.5 md:mt-3 flex flex-col gap-1.5 sm:px-2.5",
          isCompact ? "max-md:mt-2 max-md:gap-1 px-2" : "px-1.5"
        )}
      >
        {isCompact && (product.lineName || product.category?.name) ? (
          <p className="truncate text-[8px] md:text-[12px] uppercase tracking-normal leading-none text-ink-600">
            {product.lineName || product.category?.name}
          </p>
        ) : null}

        {/* Title row with icon */}
        <div className="flex items-center justify-between gap-1.5 md:gap-2">
          <Link
            href={`/products/${product.slug}`}
            className={cn(
              "py-px font-normal uppercase tracking-normal leading-none transition-opacity hover:opacity-70",
              isCompact
                ? "line-clamp-2 text-[10px] text-ink-800 md:truncate md:text-[13px]"
                : "truncate text-[12px] md:text-[14px] text-black"
            )}
          >
            {product.title || "WASHED BLACK STRAIGHT FIT DENIM"}
          </Link>

          {/* Add to cart: same bag icon as the navbar cart */}
          <button
            type="button"
            onClick={handleCartClick}
            aria-label="Add to cart"
            title="Add to cart"
            className={cn(
              "shrink-0 cursor-pointer p-1 -mr-1 text-black transition-transform duration-200 hover:scale-110 active:scale-95",
              isCompact && "max-md:hidden"
            )}
          >
            <CartIcon className="size-[15px] md:size-[18px]" />
          </button>
        </div>

        {/* Subtitle row */}
        {!isCompact && subtitle ? (
          <p className="truncate text-[11px] md:text-[14px] uppercase tracking-normal leading-none text-[#666666] font-normal">
            {subtitle}
          </p>
        ) : null}

        {/* Pricing row */}
        <div className={cn(
          "flex items-baseline gap-x-1.5 md:gap-x-2 gap-y-0.5 flex-wrap text-[12px] md:text-[14px] leading-none tracking-normal",
          isCompact && "max-md:mt-1 max-md:gap-x-3"
        )}>
          {comparePriceStr ? (
            <span className={cn("font-normal text-[#666666] line-through", isCompact && "max-md:text-[10px]")}>
              {comparePriceStr}
            </span>
          ) : null}
          <span className={isCompact ? "font-medium text-ink-900" : "font-normal text-black"}>
            {displayPrice}
          </span>
          {discountPercent > 0 ? (
            <span className={cn("text-[10px] font-normal uppercase tracking-normal text-[#ed0000]", isCompact && "max-md:hidden")}>
              SAVE {discountPercent}%
            </span>
          ) : null}
        </div>

        {/* Size Selection Row (Figma Group 3 specs on mobile, original layout on desktop) */}
        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
            isExpanded
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 md:group-hover:grid-rows-[1fr] md:group-hover:opacity-100"
          )}
        >
          <div className="overflow-hidden">
            <p role="status" className="text-[11px] md:text-[12px] uppercase leading-none tracking-normal text-[#ed0000] empty:hidden pt-0.5 md:pt-1">
              {askForSize ? "Select a size" : ""}
            </p>
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 pt-0.5 md:pt-1">
              {sizesList.map((size) => {
                const isSelected = selectedSize === size
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={(e) => handleSelectSize(size, e)}
                    className={cn(
                      "flex min-w-[36px] h-9 px-1 items-center justify-center text-[11px] font-normal uppercase leading-none tracking-normal transition-colors cursor-pointer select-none md:min-w-[36px] md:h-9 md:px-1.5 md:text-[14px]",
                      isSelected
                        ? "border border-black bg-neutral-100 text-black md:bg-white"
                        : "border border-neutral-200 bg-white text-ink-900 hover:border-black"
                    )}
                    title={`Select size ${size} and add to cart`}
                  >
                    {size}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <ProductQuickViewModal
        key={`${product.id}-${quickViewOpen ? "open" : "closed"}-${activeImageIndex}`}
        open={quickViewOpen}
        onOpenChange={setQuickViewOpen}
        product={cardToProductDetail(product)}
        gallery={gallery}
        initialImageIndex={activeImageIndex}
      />
    </article>
  )
}

export function TrendingSection({ products = [] }: { products?: ProductCard[] }) {
  return (
    <section
      id="bestsellers"
      className="w-full scroll-mt-[var(--main-navbar-height)] bg-white px-3 sm:px-6 lg:px-8 py-10 md:py-16 text-black"
    >
      <h2 data-reveal="up" className="type-title">
        Our Favourite Jeans for Men
      </h2>

      <div className="reveal-stagger mt-6 sm:mt-8 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 items-start">
        {products.map((product) => (
          <ProductCardView key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8 flex justify-center">
        <Link
          href="/shop"
          className="btn-sweep inline-flex h-11 items-center justify-center border border-black px-7 text-[14px] md:text-button font-normal uppercase"
        >
          View All
        </Link>
      </div>
    </section>
  )
}
