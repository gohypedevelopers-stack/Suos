"use client"

import Image from "next/image"
import Link from "next/link"
import {
  Check,
  Copy,
  CreditCard,
  Plus,
  RefreshCcw,
  ShieldCheck,
  Truck,
  Undo2,
  X,
} from "lucide-react"
import type { ButtonHTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode } from "react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { cn } from "@/lib/utils"
import type { ProductDetail } from "@/components/product/productData"
import type { ProductCard as HomeProductCard } from "@/components/home/TrendingSection"
import { HoverSwapImage } from "@/components/HoverSwapImage"
import { SizeChartModal } from "@/components/product/SizeChartModal"
import { ScrollRow } from "@/components/ScrollRow"
import { useCart } from "@/lib/cart-context"
import { useSiteContent } from "@/lib/site-content-context"
import { ContactLineItem } from "@/components/ContactLines"
import type { ProductCard } from "@/components/product/productData"

const deliveryIcons = {
  truck: Truck,
  exchange: RefreshCcw,
  shield: ShieldCheck,
  card: CreditCard,
  returns: Undo2,
} as const

/** Stored labels are uppercase; spec names read "Article Code", "Fit" in Figma. */
function toDisplayCase(label: string) {
  if (label !== label.toUpperCase()) return label
  return label.toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, sep, char) => sep + char.toUpperCase())
}

// The built-in chevrons are hidden; Figma uses "+" closed and "x" open.
const accordionTriggerClass =
  "h-[60px] items-center rounded-none py-0 text-h4 uppercase tracking-normal text-ink-800 hover:no-underline max-md:h-[52px] max-md:text-[15px] max-md:leading-5 [&_[data-slot=accordion-trigger-icon]]:!hidden"
const accordionBodyClass =
  "w-full min-w-0 max-w-full pb-6 text-body font-normal text-ink-700 break-words max-md:text-[13px] max-md:leading-[1.5]"

function OptionButton({
  active,
  className,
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
        "inline-flex cursor-pointer items-center justify-center border text-[18px] font-medium leading-[25px] transition-[background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/45 sm:text-h4",
        active
          ? "border-[#333333] bg-[#ebebeb] text-ink-900"
          : "border-[#e6e6e6] bg-white text-ink-650 hover:border-[#333333]",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

/** Bolds the first mention of the product (line) name inside the description (Figma). */
function DescriptionText({ text, names }: { text: string; names: string[] }) {
  const lower = text.toLowerCase()
  const productName = names.find((name) => name && lower.includes(name.toLowerCase())) ?? ""
  const index = productName ? lower.indexOf(productName.toLowerCase()) : -1
  if (index < 0) return <p className="whitespace-pre-line">{text}</p>

  return (
    <p className="whitespace-pre-line">
      {text.slice(0, index)}
      <strong className="font-bold">{text.slice(index, index + productName.length)}</strong>
      {text.slice(index + productName.length)}
    </p>
  )
}

function OfferCard({ code, headline, detail }: { code: string; headline: string; detail: string | null }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard can be blocked; the code is still visible to copy by hand.
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 border border-dashed border-black/15 px-4 py-3">
      <div className="min-w-0">
        <p className="text-body-lg text-ink-900">{code}</p>
        <p className="mt-1.5 text-body text-ink-600">
          {headline}
          {detail ? ` ${detail}` : null}
        </p>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy code ${code}`}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-body text-ink-650 underline underline-offset-[5px] hover:text-black"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  )
}

/**
 * Phones (Figma): the last word ("DENIM") always gets its own second line,
 * e.g. "WASHED BLACK STRAIGHT FIT / DENIM". One line on larger screens.
 */
function MiniCardTitle({ title }: { title: string }) {
  const text = title.trim()
  const cut = text.lastIndexOf(" ")
  if (cut < 0) return <span className="block truncate md:inline">{text}</span>
  return (
    <>
      <span className="block truncate md:inline">{text.slice(0, cut)}</span>
      <span className="block truncate md:inline"> {text.slice(cut + 1)}</span>
    </>
  )
}

function MiniProductCard({ product }: { product: HomeProductCard }) {
  return (
    <Link href={`/products/${product.slug}`} className="group block w-[180px] shrink-0 snap-start sm:w-[230px] max-md:!w-[52vw]">
      {/* Phones (Figma "More from"): 150×195 photo, 10px line name, 2-line name, 10px / 12px Medium prices. */}
      <div data-row-media className="relative aspect-[230/304] overflow-hidden bg-white max-md:aspect-[150/195]">
        {product.image ? (
          <HoverSwapImage
            src={product.image}
            hoverSrc={product.gallery?.[1]}
            alt={product.alt || product.title}
            sizes="230px"
          />
        ) : null}
      </div>
      {product.lineName || product.category?.name ? (
        <p className="mt-2.5 truncate text-[12px] uppercase leading-none text-ink-400 max-md:mt-2 max-md:px-1.5 max-md:text-[10px]">
          {product.lineName || product.category?.name}
        </p>
      ) : null}
      <p className="mt-1 px-1.5 text-[12px] uppercase leading-[15px] text-ink-800 md:mt-1.5 md:truncate md:px-0 md:text-[13px] md:leading-none">
        <MiniCardTitle title={product.title} />
      </p>
      <p className="mt-1.5 flex items-baseline gap-2 text-caption max-md:mt-2 max-md:gap-4 max-md:px-1.5 max-md:text-[12px] max-md:leading-none">
        {product.compareAtPrice ? (
          <span className="text-ink-600 line-through max-md:text-[10px]">{product.compareAtPrice}</span>
        ) : null}
        <span className="font-medium text-ink-900">{product.price}</span>
      </p>
    </Link>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AccordionItem value={title} className="border-b border-black/15">
      <AccordionTrigger className={accordionTriggerClass}>
        <span>{title}</span>
        <Plus aria-hidden="true" className="size-[22px] shrink-0 stroke-[1.5] group-aria-expanded/accordion-trigger:hidden" />
        <X aria-hidden="true" className="hidden size-[22px] shrink-0 stroke-[1.5] group-aria-expanded/accordion-trigger:block" />
      </AccordionTrigger>
      <AccordionContent className={accordionBodyClass}>{children}</AccordionContent>
    </AccordionItem>
  )
}

export function ProductSummary({
  product,
}: {
  product: ProductDetail
}) {
  const [selectedColor, setSelectedColor] = useState(product.colorName)
  const [selectedSize, setSelectedSize] = useState(
    product.sizes[1] ?? product.sizes[0]
  )
  const { addToCart, setIsCartOpen } = useCart()
  const { footer } = useSiteContent()

  // True only in the browser; the sticky bar is portalled to <body> there so the
  // sticky summary column (its own stacking context) can't paint it behind
  // later sections.
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  // Sticky add-to-cart bar: shown once the main button has scrolled off the top.
  // Opening or closing a details section changes this column's height. With the
  // column sticky, the browser would shift everything above the section; so
  // while it animates, the page scroll follows the clicked header and keeps it
  // (and all content above it) exactly where it was on screen.
  const holdSectionInPlace = (event: ReactMouseEvent<HTMLElement>) => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>('[data-slot="accordion-trigger"]')
    if (!trigger) return
    const startTop = trigger.getBoundingClientRect().top
    const until = performance.now() + 700
    const follow = () => {
      const drift = trigger.getBoundingClientRect().top - startTop
      if (Math.abs(drift) >= 1) window.scrollBy(0, drift)
      if (performance.now() < until) window.requestAnimationFrame(follow)
    }
    window.requestAnimationFrame(follow)
  }

  const addToCartRef = useRef<HTMLButtonElement>(null)
  const [showStickyBar, setShowStickyBar] = useState(false)
  // Checked on every scroll frame rather than with an IntersectionObserver:
  // a fast fling can jump past the button without ever "crossing" it.
  useEffect(() => {
    const target = addToCartRef.current
    if (!target) return
    let frame = 0
    const update = () => {
      frame = 0
      // Stays up through the rest of the page and tucks away once the site
      // footer scrolls into view, so it never covers the footer.
      const footer = document.querySelector("footer")
      const footerVisible = footer ? footer.getBoundingClientRect().top < window.innerHeight : false
      setShowStickyBar(target.getBoundingClientRect().bottom < 0 && !footerVisible)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [])

  const productCard: ProductCard = {
    id: product.id || product.slug,
    title: product.title,
    slug: product.slug,
    image: product.gallery[0]?.src || "",
    alt: product.title,
    sizes: product.sizes,
    swatches: product.colors.map((c) => c.value),
    colorName: selectedColor && selectedColor !== "Default" ? selectedColor : undefined,
    gallery: product.gallery.map((g) => g.src),
    price: product.price,
  }

  const handleAddToCart = () => {
    addToCart(productCard, selectedSize || product.sizes[0] || "")
    setIsCartOpen(true)
  }

  // Details named like "The Fit & Care" become their own accordion section;
  // short names ("Fabric", "Rise") are listed as specs under Features & Care.
  const details = product.details ?? []
  const sectionDetails = details.filter((detail) => detail.name.includes("&"))
  const specDetails = details.filter((detail) => !detail.name.includes("&"))
  const hasSection = (pattern: RegExp) => sectionDetails.some((detail) => pattern.test(detail.name))
  // Structured specs from the admin win; older products list their short-named details.
  const features: Array<{ label: string; value: string }> =
    product.features && product.features.length > 0
      ? product.features
      : specDetails.map((detail) => ({ label: toDisplayCase(detail.name), value: detail.value }))
  const hasCountryInFeatures = features.some((feature) => /origin/i.test(feature.label))
  const origin = hasCountryInFeatures ? undefined : specDetails.find((detail) => /origin/i.test(detail.name))?.value

  return (
    <aside className="self-start w-full min-w-0 max-w-full [overflow-anchor:none] lg:sticky lg:top-[calc(var(--header-stack-height)+24px)]">
      <div className="w-full min-w-0 max-w-full space-y-6 text-black max-md:space-y-5">
        <div className="max-md:mb-0">
          <p className="text-caption uppercase text-ink-400 max-md:text-[10px] max-md:leading-3">{product.editLabel}</p>
          <h1 className="mt-2 font-heading text-[20px] font-normal uppercase leading-none tracking-normal text-ink-800 sm:text-[24px] max-md:mt-1.5 max-md:!text-[16px] max-md:!leading-5">
            {product.title}
          </h1>
          {product.subtitle ? (
            <p className="mt-3 text-body text-ink-600 max-md:hidden">{product.subtitle}</p>
          ) : null}
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-3 max-md:!mt-1.5">
          <div className="flex items-baseline gap-3 max-md:gap-[14px]">
            {product.originalPrice ? (
              <span className="text-body-lg text-ink-600 line-through max-md:text-[12px] max-md:leading-[18px]">{product.originalPrice}</span>
            ) : null}
            <span className="text-h3 text-ink-900 max-md:text-[14px] max-md:font-bold max-md:leading-[18px]">{product.price}</span>
          </div>

          {product.sold ? (
            <div className="flex items-center gap-2">
              <span className="text-body text-ink-600">{product.sold}</span>
              {product.rating ? (
                <>
                  <span className="text-body text-black/25">|</span>
                  <span className="text-h4 text-ink-900">{product.rating}</span>
                </>
              ) : null}
            </div>
          ) : null}
        </div>

        <section className="space-y-3">
          <p className="text-body-lg text-ink-400 max-md:text-[13px]">
            Colour: <span className="text-ink-900">{selectedColor}</span>
          </p>

          {product.colors.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2">
            {product.colors.map((color) => {
              const isSelected = color.name === selectedColor

              return (
                <button
                  key={color.name}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Select ${color.name}`}
                  onClick={() => setSelectedColor(color.name)}
                  className={cn(
                    "flex h-[36px] w-[62px] sm:h-[40px] sm:w-[75px] cursor-pointer items-stretch justify-stretch bg-white transition-[box-shadow] duration-200 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/45",
                    isSelected
                      ? "border-[2px] border-black p-[3px]"
                      : "border border-neutral-200 p-0"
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
          ) : null}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-body text-ink-400 max-md:text-[13px]">
              Size: <span className="text-ink-900">{selectedSize}</span>
            </p>
            <SizeChartModal fitType={product.fitType} image={product.gallery[0]}>
              <button
                type="button"
                className="cursor-pointer text-body text-ink-650 underline underline-offset-[4px] transition-colors hover:text-black max-md:text-[13px]"
              >
                Discover your Size
              </button>
            </SizeChartModal>
          </div>

          {/* Phones: five equal boxes per row (mobile design). */}
          <div id="size-guide" className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-5">
            {product.sizes.map((size) => (
              <OptionButton
                key={size}
                active={selectedSize === size}
                onClick={() => setSelectedSize(size)}
                className="h-11 min-w-[75px] px-3 max-md:min-w-0 max-md:px-0 max-md:!text-[15px]"
              >
                {size}
              </OptionButton>
            ))}
          </div>

          {product.modelInfo || product.fitNote ? (
            <div className="space-y-1 pt-1 text-body text-ink-600 max-md:font-sans max-md:text-[11px] max-md:font-normal max-md:leading-none max-md:tracking-normal max-md:text-black">
              {product.modelInfo ? <p>{product.modelInfo}</p> : null}
              {product.fitNote ? <p>Fit Note: {product.fitNote}</p> : null}
            </div>
          ) : null}
        </section>

        {/* Figma: a single full-width outlined Add to Cart (571 x 53). */}
        <button
          ref={addToCartRef}
          type="button"
          onClick={handleAddToCart}
          className="mt-8 flex h-12 w-full cursor-pointer items-center justify-center btn-sweep border border-black text-[18px] font-medium uppercase tracking-[0.01em] text-black active:scale-[0.99] sm:h-[53px] sm:text-h3 max-md:!mt-0 max-md:!h-12 max-md:!text-[13px]"
        >
          Add To Cart
        </button>

        {product.offers && product.offers.length > 0 ? (
          <section aria-label="Offers" className="space-y-2">
            {product.offers.map((offer) => (
              <OfferCard key={offer.code} {...offer} />
            ))}
          </section>
        ) : null}

        {product.bundleLine ? (
          <p className="border border-black/15 px-4 py-3 text-body text-ink-900">{product.bundleLine}</p>
        ) : null}

        {product.deliveryPerks.length > 0 ? (
        <section aria-label="Delivery and returns" className="grid grid-cols-2 gap-2">
          {product.deliveryPerks.map((perk) => {
            const Icon = deliveryIcons[perk.icon]

            return (
              <div
                key={perk.label}
                className="flex h-10 min-w-0 items-center gap-2 border border-black/10 bg-[#fafafa] px-3 text-[#080808] max-md:px-2"
              >
                <Icon className="size-4 shrink-0 stroke-[1.5]" aria-hidden="true" />
                {/* leading-[1.35], not leading-none: truncate clips to the line box, which cut off descenders ("g", "y"). */}
                <p className="min-w-0 truncate whitespace-nowrap text-[14px] leading-[1.35] max-md:font-['Akzidenz-Grotesk_Pro'] max-md:!text-[10px] max-md:font-normal max-md:tracking-normal">
                  {perk.label}
                  {perk.detail ? <span className="text-ink-600"> · {perk.detail}</span> : null}
                </p>
              </div>
            )
          })}
        </section>
        ) : null}

        {product.highlightStrip && product.highlightStrip.length > 0 ? (
          <section aria-label="Highlights" className="grid grid-cols-2 gap-px bg-black/10 sm:grid-cols-4">
            {product.highlightStrip.map((tile, index) => (
              <div key={index} className="bg-white px-3 py-3 text-center">
                <p className="text-caption font-medium uppercase text-ink-900">{tile.title}</p>
                {tile.text ? <p className="mt-1.5 text-[13px] leading-[17px] text-ink-600">{tile.text}</p> : null}
              </div>
            ))}
          </section>
        ) : null}

        {product.moreFrom ? (
          <section className="space-y-4 pt-4 max-md:pt-2">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-h4 font-normal uppercase text-black max-md:text-[16px] max-md:leading-none">
                More from {product.moreFrom.title}
              </h2>
              {product.moreFrom.href ? (
                <Link href={product.moreFrom.href} className="text-body text-ink-650 underline underline-offset-[5px] hover:text-black max-md:text-[13px]">
                  View all
                </Link>
              ) : null}
            </div>
            {/* Phones: the row runs edge to edge, past the page padding. */}
            <div className="max-sm:-mx-4 sm:max-md:-mx-6">
              <ScrollRow className="gap-0.5 pb-1 sm:gap-1" label="More from this collection">
                {product.moreFrom.products.map((item) => (
                  <MiniProductCard key={item.id} product={item} />
                ))}
              </ScrollRow>
            </div>
          </section>
        ) : null}

        {product.completeLookProducts && product.completeLookProducts.length > 0 ? (
          <section className="space-y-4 pt-2">
            <h2 className="text-h4 font-normal uppercase text-black max-md:text-[16px] max-md:leading-5">Complete the Look</h2>
            <div className="max-sm:-mx-4 sm:max-md:-mx-6">
              <ScrollRow className="gap-0.5 pb-1 sm:gap-1" label="Complete the look">
                {product.completeLookProducts.map((item) => (
                  <MiniProductCard key={item.id} product={item} />
                ))}
              </ScrollRow>
            </div>
          </section>
        ) : null}

        <Accordion
          id="details"
          type="single"
          defaultValue="Features & Care"
          collapsible
          className="mt-8 border-t border-black/15"
          onClickCapture={holdSectionInPlace}
        >
          <Section title="Features & Care">
            <div className="space-y-4">
              {product.description ? (
                <DescriptionText text={product.description} names={[toDisplayCase(product.editLabel), product.title]} />
              ) : !features.length ? (
                <p>{product.detailsBody || "No details provided."}</p>
              ) : null}
              {features.length > 0 ? (
                <div>
                  <p className="uppercase text-ink-800">Features</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {features.map((feature, idx) => (
                      <li key={idx}>
                        {feature.label}: {feature.value}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </Section>

          {!hasSection(/fit|care/i) ? (
            <Section title="The Fit & Care">
              <div className="space-y-4">
                {product.fitHeadline ? <p className="uppercase text-ink-800">{product.fitHeadline}</p> : null}
                {product.fitText ? <p className="whitespace-pre-line">{product.fitText}</p> : null}
                {product.modelInfo || product.fitNote ? (
                  <div className="space-y-1">
                    {product.modelInfo ? <p>{product.modelInfo}</p> : null}
                    {product.fitNote ? <p>Fit Note: {product.fitNote}</p> : null}
                  </div>
                ) : null}
                {product.careNotes.length > 0 ? (
                  <div>
                    <p className="uppercase text-ink-800">Care</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {product.careNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </Section>
          ) : null}
          {!hasSection(/shipping|return|exchange/i) ? (
            <Section title="Shipping, Returns & Exchanges">
              <div className="space-y-4">
                {(product.shippingSections ?? [{ title: "", lines: product.shippingNotes }]).map((section, index) => (
                  <div key={index}>
                    {section.title ? <p className="uppercase text-ink-800">{section.title}</p> : null}
                    <ul className={cn("space-y-1", section.title && "mt-2 list-disc pl-5")}>
                      {section.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                ))}
                <Link href="/returns-policy" className="inline-block underline underline-offset-[5px]">
                  Read the full shipping, returns &amp; exchange policy
                </Link>
              </div>
            </Section>
          ) : null}
          {sectionDetails.map((detail, idx) => (
            <Section key={`${detail.name}-${idx}`} title={toDisplayCase(detail.name)}>
              <p className="whitespace-pre-line">{detail.value}</p>
            </Section>
          ))}
          {!hasSection(/origin|contact/i) ? (
            <Section title="Origin & Contact">
              <ul className="space-y-2">
                {product.origin ? <li className="whitespace-pre-line">{product.origin}</li> : null}
                {origin ? <li>Country of Origin: {origin}</li> : null}
                {footer.contactGroups.map((group, index) => (
                  <li key={`${group.heading}-${index}`}>
                    <span className="text-ink-800">{group.heading}</span>
                    {group.lines.map((line, lineIndex) => (
                      <ContactLineItem key={lineIndex} line={line} />
                    ))}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </Accordion>
      </div>

      {/* Figma: "Should be sticky" — compact add-to-cart card once the main button scrolls away. */}
      {isClient
        ? createPortal(
              <div
                aria-hidden={!showStickyBar}
                className={cn(
                  "fixed inset-x-0 bottom-0 z-40 bg-[#f9f9f9] text-black shadow-[0_-4px_18px_rgba(0,0,0,0.08)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:inset-x-auto lg:bottom-6 lg:right-8 lg:w-[min(538px,calc(40vw-3rem))] lg:shadow-[0_6px_24px_rgba(0,0,0,0.1)]",
                  showStickyBar ? "translate-y-0" : "pointer-events-none translate-y-[calc(100%+24px)]"
                )}
              >
                {/* Figma: photo | line, title, size | price row with Add to cart on the right. */}
                <div className="flex gap-3 py-[3px] pl-1 pr-3 sm:h-[127px] sm:gap-2 sm:p-[5px] sm:pr-3">
                  {product.gallery[0]?.src ? (
                    <div className="relative h-[76px] w-[56px] shrink-0 overflow-hidden bg-white sm:h-[117px] sm:w-[86px]">
                      <Image src={product.gallery[0].src} alt="" fill sizes="86px" className="object-cover" />
                    </div>
                  ) : null}
                  <div className="flex min-w-0 flex-1 flex-col pt-1.5 sm:pt-[6px]">
                    {product.editLabel ? (
                      <p className="truncate text-[8px] uppercase leading-none text-ink-400 sm:text-[14px]">{product.editLabel}</p>
                    ) : null}
                    <p className="mt-1.5 line-clamp-2 text-[12px] uppercase leading-none text-black sm:mt-2 sm:text-[18px] sm:leading-[1.2]">
                      {product.title}
                    </p>
                    {selectedSize ? (
                      <p className="mt-2 text-[8px] leading-none text-ink-400 sm:mt-2 sm:text-[14px]">Size: {selectedSize}</p>
                    ) : null}
                    <div className="mt-auto mb-1.5 flex items-center justify-between gap-3 pt-0.5 sm:mb-[6px] sm:pt-1.5">
                      <p className="flex flex-wrap items-baseline gap-x-3 leading-none sm:gap-x-4">
                        {product.originalPrice ? (
                          <span className="text-[10px] text-ink-400 line-through sm:text-[18px]">{product.originalPrice}</span>
                        ) : null}
                        <span className="text-[12px] font-medium text-black sm:text-[22px]">{product.price}</span>
                      </p>
                      <button
                        type="button"
                        tabIndex={showStickyBar ? 0 : -1}
                        onClick={handleAddToCart}
                        className="h-5 shrink-0 cursor-pointer bg-black px-1.5 text-[10px] font-medium uppercase leading-none text-white transition-opacity hover:opacity-85 sm:h-[27px] sm:px-3 sm:text-[16px]"
                      >
                        Add To Cart
                      </button>
                    </div>
                  </div>
                </div>
              </div>,
            document.body,
          )
        : null}
    </aside>
  )
}
