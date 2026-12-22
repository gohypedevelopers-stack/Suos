/**
 * Storefront pricing rules shared by the checkout UI and the server. The
 * server is the source of truth: it recomputes every amount from the
 * database and these rules, never from client-submitted prices.
 */

export const SHIPPING_METHODS = {
  standard: { label: "Free Delivery", price: 0 },
  "second-day": { label: "Free Delivery", price: 0 },
  "next-day": { label: "Free Delivery", price: 0 },
} as const

export type ShippingMethodId = keyof typeof SHIPPING_METHODS

/** Every delivery option is free, so a free-shipping code adds nothing. */
export const SHIPPING_IS_ALWAYS_FREE = Object.values(SHIPPING_METHODS).every((method) => method.price === 0)

/**
 * An order-wide "Automatic" discount from Admin > Discounts. There is no
 * hard-coded offer: if none is active, orders get no automatic discount.
 */
export type AutomaticOffer = {
  id: string
  title: string
  valueType: "PERCENTAGE" | "FIXED"
  value: number
  minimumAmount: number | null
  minimumQuantity: number | null
}

export type MinimumRule = {
  minimumAmount: number | null
  minimumQuantity: number | null
}

export function discountAmount(valueType: string, value: number, subtotal: number) {
  if (subtotal <= 0 || !(value > 0)) return 0
  if (valueType === "PERCENTAGE") return Math.round((subtotal * Math.min(value, 100)) / 100)
  if (valueType === "FIXED") return Math.min(subtotal, Math.round(value))
  return 0
}

export function meetsMinimum(rule: MinimumRule, subtotal: number, quantity: number) {
  if (rule.minimumAmount !== null && subtotal < rule.minimumAmount) return false
  if (rule.minimumQuantity !== null && quantity < rule.minimumQuantity) return false
  return true
}

/** The automatic offer that saves the customer the most, if any applies. */
export function bestAutomaticOffer(offers: AutomaticOffer[], subtotal: number, quantity: number) {
  let best: { offer: AutomaticOffer; amount: number } | null = null
  for (const offer of offers) {
    if (!meetsMinimum(offer, subtotal, quantity)) continue
    const amount = discountAmount(offer.valueType, offer.value, subtotal)
    if (amount > 0 && (!best || amount > best.amount)) best = { offer, amount }
  }
  return best
}

/**
 * Codes don't stack with automatic offers: the order gets whichever saves
 * more. On a tie the automatic offer is kept, so the code isn't used up.
 */
export function pickDiscount(automaticAmount: number, codeAmount: number): "automatic" | "code" | null {
  if (codeAmount > automaticAmount) return "code"
  if (automaticAmount > 0) return "automatic"
  return null
}

export function formatRupees(amount: number) {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`
}

/** "10% off" / "₹500 off" */
export function describeValue(valueType: string, value: number) {
  return valueType === "PERCENTAGE" ? `${value}% off` : `${formatRupees(value)} off`
}

export function formatOrderReference(number: number) {
  return `SUOS-${String(number).padStart(5, "0")}`
}
