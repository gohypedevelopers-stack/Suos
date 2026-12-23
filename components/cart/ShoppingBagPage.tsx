"use client"

import Image from "next/image"
import Link from "next/link"
import { Minus, Plus, ChevronDown, CheckCircle2, LoaderCircle, ShoppingBag, Tag } from "lucide-react"
import { useState } from "react"

import { useCart, type CartItem } from "@/lib/cart-context"
import { trendingProducts } from "@/components/product/productData"
import { usePageContent } from "@/lib/site-content-context"
import { describeCode, useOrderDiscount, type OrderDiscount } from "@/lib/use-order-discount"

/* ─────────────────────────────────────────────
   Price & number formatting
───────────────────────────────────────────── */
function formatPrice(price: string | number | null | undefined): string {
  if (price === null || price === undefined || price === "") return "—"
  if (typeof price === "number") {
    return `₹${price.toLocaleString("en-IN")}`
  }
  const raw = price.replace(/[^\d.]/g, "")
  const num = parseFloat(raw)
  if (isNaN(num)) return price
  return `₹${num.toLocaleString("en-IN")}`
}

function parseAmount(price: string | null | undefined): number {
  if (!price) return 0
  const raw = price.replace(/[^\d.]/g, "")
  return parseFloat(raw) || 0
}

// Only for bag items saved before the colour name was kept with the item.
// #171717 is left out: the store uses it for any colour it can't name.
const COLOR_NAME_MAP: Record<string, string> = {
  "#191970": "Midnight Blue",
  "#000000": "Black",
  "#1a1a1a": "Jet Black",
  "#ffffff": "White",
  "#f5f5f5": "Off White",
  "#2c3e50": "Dark Slate",
  "#808080": "Grey",
  "#4a5568": "Slate Grey",
  "#718096": "Cool Grey",
  "#1e3a8a": "Deep Navy",
  "#3b82f6": "Classic Blue",
  "#0f766e": "Deep Teal",
  "#374151": "Charcoal",
  "#6b7280": "Stone",
  "#d1d5db": "Light Grey",
  "#b45309": "Amber",
  "#78350f": "Dark Tan",
  "#a16207": "Olive",
}

/** The colour the shopper picked; null when the bag doesn't know it. */
function resolveColorInfo(item: CartItem): { label: string; hex?: string } | null {
  const swatch = item.swatches?.[0]
  const name = item.colorName?.trim()
  if (name && name.toLowerCase() !== "not specified") {
    const colors = (item as { colors?: Array<{ name: string; value: string }> }).colors
    const hex = colors?.find((color) => color.name.toLowerCase() === name.toLowerCase())?.value ?? swatch
    // #171717 also stands for "unknown colour"; don't paint a black dot next to "Rust".
    const showDot = hex && (hex.toLowerCase() !== "#171717" || /black/i.test(name))
    return { label: name, hex: showDot ? hex : undefined }
  }
  const label = swatch ? COLOR_NAME_MAP[swatch.toLowerCase()] : undefined
  return label ? { label, hex: swatch } : null
}

/* ─────────────────────────────────────────────
   Cart item row (SUOS Brand Style)
───────────────────────────────────────────── */
function CartItemRow({ item }: { item: CartItem }) {
  const { removeFromCart, updateQuantity } = useCart()
  const itemPrice = parseAmount(item.price)
  const comparePrice = item.compareAtPrice ? parseAmount(item.compareAtPrice) : null

  const colorInfo = resolveColorInfo(item)

  return (
    <article className="border-b border-black/15 py-5 sm:py-6">
      <div className="flex gap-4 sm:gap-6">
        {/* Product image */}
        <div className="relative aspect-[3/4] w-[84px] sm:w-[105px] shrink-0 overflow-hidden bg-neutral-100">
          <Link
            href={item.slug ? `/products/${item.slug}` : "#"}
            className="block h-full w-full"
            tabIndex={-1}
            aria-hidden="true"
          >
            <Image
              src={item.image}
              alt={item.alt || item.title || "Product"}
              fill
              sizes="105px"
              className="object-cover transition-transform duration-500 hover:scale-105"
            />
          </Link>
          {item.badge && (
            <span className="absolute bottom-1.5 left-1.5 rounded-[2px] bg-slate-100/95 px-1.5 py-0.5 text-[11px] font-normal tracking-[0.02em] text-blue-900 shadow-xs">
              {item.badge}
            </span>
          )}
        </div>

        {/* Details & Top-right stepper */}
        <div className="flex min-w-0 flex-1 flex-col justify-start">
          {/* Top row: Title and Stepper */}
          <div className="flex items-start justify-between gap-3">
            <Link
              href={item.slug ? `/products/${item.slug}` : "#"}
              className="min-w-0 text-[13px] sm:text-[14px] font-normal leading-[1.4] text-black transition-opacity hover:opacity-60"
            >
              {item.title || "SIGNATURE ITEM"}
            </Link>

            {/* Stepper like before */}
            <div className="flex shrink-0 items-center border border-black/25 bg-white">
              <button
                type="button"
                onClick={() => updateQuantity(item.id, item.size, item.quantity - 1)}
                aria-label="Decrease quantity"
                className="flex size-7 items-center justify-center text-black transition-colors hover:bg-black/5 cursor-pointer"
              >
                <Minus className="size-3" />
              </button>
              <span className="w-7 text-center text-[12px] font-normal text-black">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(item.id, item.size, item.quantity + 1)}
                aria-label="Increase quantity"
                className="flex size-7 items-center justify-center text-black transition-colors hover:bg-black/5 cursor-pointer"
              >
                <Plus className="size-3" />
              </button>
            </div>
          </div>

          {/* Price row */}
          {/* Line total, matching checkout; the unit price shows when there's more than one. */}
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px] sm:text-[14px]">
            {comparePrice && comparePrice > itemPrice && (
              <span className="text-neutral-400 line-through text-[12px]">
                {formatPrice(comparePrice * item.quantity)}
              </span>
            )}
            <span className="font-normal text-black">
              {itemPrice > 0 ? formatPrice(itemPrice * item.quantity) : formatPrice(item.price)}
            </span>
            {item.quantity > 1 && itemPrice > 0 ? (
              <span className="text-[12px] text-neutral-500">({formatPrice(itemPrice)} each)</span>
            ) : null}
          </div>

          {/* Attributes (Color & Size) */}
          <div className="mt-1.5 space-y-0.5 text-[12px] font-normal text-neutral-600">
            {colorInfo ? (
              <p className="flex items-center gap-1.5">
                <span>Color:</span>
                {colorInfo.hex && (
                  <span
                    className="size-2.5 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: colorInfo.hex }}
                    aria-hidden="true"
                  />
                )}
                <span className="text-black">{colorInfo.label}</span>
              </p>
            ) : null}

            {item.size && (
              <p>
                Size: <span className="text-black">{item.size}</span>
              </p>
            )}
          </div>

          {/* Delivery perk / badge */}
          <div className="mt-1">
            <span className="text-[11px] font-normal text-neutral-500">
              {item.badge ? `${item.badge} · Pre-paid eligible` : "Complimentary Express Delivery Eligible"}
            </span>
          </div>
        </div>
      </div>

      {/* Stock info and Actions row (underneath) */}
      <div className="mt-3.5 sm:mt-4 space-y-2">
        <p className="text-[12px] font-normal text-neutral-700">
          <span className="text-emerald-700 font-normal">In Stock:</span> Ships in 1–2 business days
        </p>

        <div className="flex items-center gap-5 text-[13px] font-normal text-ink-650">
          <Link
            href={item.slug ? `/products/${item.slug}` : "#"}
            className="underline underline-offset-[5px] transition-colors hover:text-black"
          >
            Edit
          </Link>
          <button
            type="button"
            className="cursor-pointer underline underline-offset-[5px] transition-colors hover:text-black"
          >
            Save for later
          </button>
          <button
            type="button"
            onClick={() => removeFromCart(item.id, item.size)}
            className="cursor-pointer underline underline-offset-[5px] transition-colors hover:text-black"
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  )
}

/* ─────────────────────────────────────────────
   Promo code row
───────────────────────────────────────────── */
function PromoCodeAccordion({ pricing }: { pricing: OrderDiscount }) {
  const page = usePageContent("cartPage")
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState("")
  const [message, setMessage] = useState<{ tone: "ok" | "info" | "error"; text: string } | null>(null)
  const applied = pricing.code

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || pricing.isApplying) return
    const result = await pricing.applyCode(code)
    setMessage({ tone: result.ok ? "ok" : result.info ? "info" : "error", text: result.message })
    if (result.ok || result.info) setCode("")
  }

  return (
    <div className="border-t border-black/15 pt-4">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-[13px] uppercase tracking-[0.04em] text-black transition-colors hover:opacity-70"
      >
        <span className="flex items-center gap-2">
          <Tag className="size-3.5 text-black/60" />
          {page.text("promo", "label")}
        </span>
        <ChevronDown
          className={`size-4 text-black/60 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open || applied ? (
        <div className="mt-3">
          {applied ? (
            <div className="flex items-center justify-between gap-3 border border-black/15 bg-neutral-50 px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-black" />
                <div className="min-w-0">
                  <p className="text-[12px] uppercase tracking-[0.04em] text-black">{applied.code}</p>
                  <p className="text-[11px] text-black/60">{pricing.codeNote ?? describeCode(applied)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  pricing.removeCode()
                  setMessage(null)
                }}
                className="shrink-0 cursor-pointer text-[13px] text-ink-650 underline underline-offset-[5px] hover:text-black"
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApply}>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase())
                    setMessage(null)
                  }}
                  placeholder="Enter promo code"
                  aria-label="Promo code"
                  disabled={pricing.isApplying}
                  className="min-w-0 flex-1 border border-black/25 bg-white px-3 py-2 text-[12px] uppercase tracking-[0.04em] placeholder:normal-case placeholder:tracking-normal placeholder:text-black/35 focus:border-black focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={pricing.isApplying || !code.trim()}
                  className="flex min-w-[72px] cursor-pointer items-center justify-center border border-black bg-black px-4 text-[12px] uppercase tracking-[0.04em] text-white transition-colors hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pricing.isApplying ? <LoaderCircle className="size-3.5 animate-spin" /> : "Apply"}
                </button>
              </div>
            </form>
          )}
          {message ? (
            <p role="status" className={`mt-2 text-[11px] leading-[1.5] ${message.tone === "error" ? "text-red-700" : "text-black/70"}`}>
              {message.text}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/* ─────────────────────────────────────────────
   Rewards Banner (SUOS Monochrome Luxury Card)
───────────────────────────────────────────── */
function SuosRewardsCard({ subtotal }: { subtotal: number }) {
  const page = usePageContent("cartPage")
  const points = Math.max(100, Math.round(subtotal * 0.1))

  return (
    <div className="border border-black bg-black p-5 text-center sm:text-left text-white">
      <h3 className="text-[14px] font-normal uppercase tracking-[0.04em] text-white">
        SUOS <span className="font-normal text-white/70">{page.text("rewards", "heading")}</span>
      </h3>
      <p className="mt-1 text-[12px] leading-[1.5] text-white/75">
        You could earn <strong className="font-normal text-white">{points} points</strong> on this order.
      </p>
      <Link
        href="/contact"
        className="mt-2.5 inline-block text-[13px] font-normal text-white underline underline-offset-[5px] transition-opacity hover:opacity-75"
      >
        {page.text("rewards", "text")}
      </Link>
    </div>
  )
}

/* ─────────────────────────────────────────────
   Order Summary (SUOS Minimalist Right Column)
───────────────────────────────────────────── */
function ShoppingBagSummary({
  subtotal,
  itemCount,
  pricing,
}: {
  subtotal: number
  itemCount: number
  pricing: OrderDiscount
}) {
  const page = usePageContent("cartPage")
  const finalTotal = Math.max(0, subtotal - pricing.discount)
  const installment = Math.round(finalTotal / 4)

  return (
    <div className="space-y-4 lg:sticky lg:top-8">
      {/* Rewards Header Card */}
      {page.show("rewards") ? <SuosRewardsCard subtotal={subtotal} /> : null}

      {/* Main Order Summary Box */}
      <aside className="border border-black/15 bg-white p-6 text-black sm:p-7">
        <h2 className="text-[15px] font-normal uppercase tracking-[0.04em] text-black">
          Order Summary ({itemCount} {itemCount === 1 ? "item" : "items"})
        </h2>

        {/* Pricing rows */}
        <div className="mt-6 space-y-3 text-[13px] tracking-[0.02em]">
          <div className="flex items-center justify-between text-black/80">
            <span className="uppercase tracking-[0.04em]">Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          {pricing.automatic ? (
            <div className="flex items-center justify-between gap-3 text-black font-normal">
              <span className="min-w-0 uppercase tracking-[0.04em]">{pricing.automatic.offer.title}</span>
              <span className="shrink-0">-{formatPrice(pricing.automatic.amount)}</span>
            </div>
          ) : null}

          {pricing.code && pricing.used === "code" ? (
            <div className="flex items-center justify-between gap-3 text-black font-normal">
              <span className="flex min-w-0 items-center gap-1.5 uppercase tracking-[0.04em]">
                <Tag className="size-3 shrink-0" />
                Coupon ({pricing.code.code})
              </span>
              <span className="shrink-0">-{formatPrice(pricing.codeAmount)}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-between text-black/80">
            <span className="uppercase tracking-[0.04em]">GST (Taxes)</span>
            <span className="text-[12px] uppercase text-black/55">Included in MRP</span>
          </div>

          <div className="flex items-center justify-between text-black/80">
            <span className="uppercase tracking-[0.04em]">Standard Shipping</span>
            <span className="font-normal text-black uppercase tracking-[0.04em]">FREE</span>
          </div>
        </div>

        {/* Promo Code Accordion */}
        {page.show("promo") ? (
          <div className="mt-5">
            <PromoCodeAccordion pricing={pricing} />
          </div>
        ) : null}

        {/* Divider */}
        <div className="my-5 border-t border-black/15" />

        {/* Estimated Total */}
        <div className="flex items-baseline justify-between">
          <span className="text-[14px] font-normal uppercase tracking-[0.04em] text-black">
            Estimated Total
          </span>
          <span className="text-[20px] font-normal tracking-[0.02em] text-black">
            {formatPrice(finalTotal)}
          </span>
        </div>

        {/* Installment note */}
        {page.show("installments") ? (
          <p className="mt-2 text-[11px] leading-[1.5] tracking-[0.02em] text-black/65">
            4 interest-free payments of <strong className="text-black">{formatPrice(installment)}</strong> with UPI or Netbanking ⓘ
          </p>
        ) : null}

        {/* Primary CTA */}
        <div className="mt-6">
          <Link
            href="/checkout"
            className="flex h-12 w-full items-center justify-center bg-black text-[14px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-90 active:scale-[0.99]"
          >
            {page.text("summary", "checkout")}
          </Link>
        </div>

        {page.show("express") ? (
        <>
        {/* Express Checkout Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-black/15" />
          </div>
          <span className="relative bg-white px-3 text-[11px] uppercase tracking-[0.04em] text-black/50">
            or checkout with
          </span>
        </div>

        {/* Express Payment Buttons */}
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
          <Link
            href="/checkout"
            className="flex h-10 items-center justify-center border border-black bg-white px-1 sm:px-2 text-center text-[11px] min-[360px]:text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.02em] sm:tracking-[0.04em] text-black transition-colors hover:bg-black hover:text-white"
          >
            UPI / GPay
          </Link>
          <Link
            href="/checkout"
            className="flex h-10 items-center justify-center border border-black bg-white px-1 sm:px-2 text-center text-[11px] min-[360px]:text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.02em] sm:tracking-[0.04em] text-black transition-colors hover:bg-black hover:text-white"
          >
            Cards / Netbanking
          </Link>
        </div>
        </>
        ) : null}

        {/* Trust & Policy Details */}
        <div className="mt-8 space-y-2 border-t border-black/15 pt-6 text-center text-[11px] uppercase tracking-[0.04em] text-black/55">
          {page.show("trust")
            ? page.lines("trust", "lines").map((line, index) => (
                <p key={line} className={index === 0 ? "font-normal text-black/80" : undefined}>{line}</p>
              ))
            : null}
          <p className="pt-1">
            Need Help?{" "}
            <a href="mailto:info@suos.in" className="underline hover:text-black">
              info@suos.in
            </a>
          </p>
          <div className="flex justify-center gap-3 pt-1 text-[11px]">
            <Link href="/returns-policy" className="underline hover:text-black">
              Shipping Info
            </Link>
            <span>·</span>
            <Link href="/returns-policy" className="underline hover:text-black">
              Returns Policy
            </Link>
          </div>
        </div>
      </aside>
    </div>
  )
}

/* ─────────────────────────────────────────────
   Empty Bag State
───────────────────────────────────────────── */
function EmptyBagState() {
  const page = usePageContent("cartPage")
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <ShoppingBag className="mb-6 size-12 text-black/20" strokeWidth={1} />
      <h2 className="type-title text-black">
        {page.text("empty", "heading")}
      </h2>
      <p className="mt-2 max-w-sm text-[13px] uppercase tracking-[0.04em] text-black/50">
        {page.text("empty", "text")}
      </p>
      <Link
        href="/shop"
        className="mt-8 inline-flex h-12 items-center bg-black px-8 text-[14px] uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-90"
      >
        {page.text("empty", "button")}
      </Link>
    </div>
  )
}

/* ─────────────────────────────────────────────
   "Before You Go" Recommendations Grid
───────────────────────────────────────────── */
function BeforeYouGoSection() {
  const page = usePageContent("cartPage")
  const recommendations = trendingProducts.slice(0, 4)
  if (!page.show("recommendations")) return null

  return (
    <section className="mt-20 border-t border-black/15 pt-12">
      <div className="flex items-start sm:items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h2 className="type-title text-black">
            {page.text("recommendations", "heading")}
          </h2>
          <p className="mt-1 text-[11px] sm:text-[12px] uppercase tracking-[0.04em] text-black/45">
            {page.text("recommendations", "text")}
          </p>
        </div>
        <Link
          href="/shop"
          className="shrink-0 whitespace-nowrap pt-0.5 text-body text-ink-650 underline underline-offset-[5px] transition-colors hover:text-black sm:pt-0"
        >
          View all
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
        {recommendations.map((prod, idx) => (
          <Link
            key={prod.id || idx}
            href={prod.slug ? `/products/${prod.slug}` : "/shop"}
            className="group flex flex-col"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-100">
              <Image
                src={prod.image}
                alt={prod.alt || prod.title || "SUOS Product"}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {prod.badge && (
                <span className="absolute left-2.5 top-2.5 bg-black px-2 py-0.5 text-[11px] uppercase tracking-[0.04em] text-white">
                  {prod.badge}
                </span>
              )}
            </div>
            <div className="mt-3 space-y-1">
              <h3 className="truncate text-[12px] font-normal uppercase tracking-[0.04em] text-black group-hover:opacity-70 sm:text-[13px]">
                {prod.title || "SIGNATURE ATELIER PIECE"}
              </h3>
              <p className="text-[12px] font-normal tracking-[0.02em] text-black sm:text-[13px]">
                {prod.price && prod.price !== "N/A" ? formatPrice(prod.price) : "₹4,990"}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────────
   Main Shopping Bag Page
───────────────────────────────────────────── */
export function ShoppingBagPage() {
  const page = usePageContent("cartPage")
  const { cart, totalItems } = useCart()

  const subtotal = cart.reduce(
    (sum, item) => sum + parseAmount(item.price) * item.quantity,
    0
  )
  const pricing = useOrderDiscount(subtotal, totalItems)
  const finalTotal = Math.max(0, subtotal - pricing.discount)

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="w-full px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {cart.length === 0 ? (
          <div>
            <EmptyBagState />
            <BeforeYouGoSection />
          </div>
        ) : (
          <div>
            {/* Top Page Title & Total */}
            <div className="border-b border-black/15 pb-5">
              <div className="flex items-baseline justify-between gap-3">
                <h1 className="type-title flex flex-wrap items-baseline gap-1.5 sm:gap-2 text-black">
                  <span>{page.text("header", "heading")}</span>
                  <span className="text-[13px] sm:text-[15px] font-normal text-black/50 tracking-[0.04em]">
                    ({totalItems} {totalItems === 1 ? "item" : "items"})
                  </span>
                </h1>
                <span className="shrink-0 text-[18px] sm:text-[22px] font-normal tracking-[0.02em] text-black">
                  {formatPrice(finalTotal)}
                </span>
              </div>

              {/* Alert notice */}
              {page.show("urgency") ? (
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.04em] text-black/65">
                <svg className="size-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="8" cy="8" r="8" fill="black" />
                  <path d="M8 3.75a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 8 3.75zm0 8a.875.875 0 1 1 0-1.75.875.875 0 0 1 0 1.75z" fill="white" />
                </svg>
                <span>{page.text("urgency", "text")}</span>
              </div>
              ) : null}
            </div>

            {/* Main 2-Column Content */}
            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start xl:gap-14">
              {/* Left Column: Items List */}
              <section>
                <div className="divide-y divide-transparent">
                  {cart.map((item) => (
                    <CartItemRow key={`${item.id}-${item.size}`} item={item} />
                  ))}
                </div>

                {/* Gift Option Box */}
                {page.show("gift") ? (
                  <div className="mt-8 border border-black/15 bg-neutral-50 px-5 py-4 text-center text-[12px] uppercase tracking-[0.04em] text-black/75">
                    {page.text("gift", "text")}
                  </div>
                ) : null}
              </section>

              {/* Right Column: Sticky Summary & Checkout */}
              <ShoppingBagSummary subtotal={subtotal} itemCount={totalItems} pricing={pricing} />
            </div>

            {/* "Before You Go" Recommendations */}
            <BeforeYouGoSection />
          </div>
        )}
      </div>
    </main>
  )
}
