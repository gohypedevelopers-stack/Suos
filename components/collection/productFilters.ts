import type { ProductCard } from "@/components/home/TrendingSection"

/**
 * Collection / shop filters, built from the products actually on the page:
 * categories, price bands, colours, sizes and edits (badges / sale) that at
 * least one product has. Options within a group widen the results (OR);
 * different groups narrow them (AND).
 */

export type FilterGroupId = "category" | "price" | "color" | "size" | "edits"

export type FilterOption = { value: string; label: string; count: number }

export type FilterGroup = { id: FilterGroupId; label: string; options: FilterOption[] }

export type SelectedFilters = Partial<Record<FilterGroupId, string[]>>

const PRICE_BANDS: { value: string; label: string; min: number; max: number }[] = [
  { value: "0-1500", label: "Under ₹1500", min: 0, max: 1500 },
  { value: "1500-2000", label: "₹1500 - ₹2000", min: 1500, max: 2000 },
  { value: "2000-2500", label: "₹2000 - ₹2500", min: 2000, max: 2500 },
  { value: "2500-3000", label: "₹2500 - ₹3000", min: 2500, max: 3000 },
  { value: "3000-3500", label: "₹3000 - ₹3500", min: 3000, max: 3500 },
  { value: "3500-4000", label: "₹3500 - ₹4000", min: 3500, max: 4000 },
  { value: "4000-up", label: "₹4000 & above", min: 4000, max: Infinity },
]

function priceOf(product: ProductCard): number | null {
  if (!product.price || product.price === "N/A") return null
  const value = Number.parseInt(product.price.replace(/[^\d]/g, ""), 10)
  return Number.isFinite(value) ? value : null
}

function isOnSale(product: ProductCard) {
  const price = priceOf(product)
  const compare = product.compareAtPrice
    ? Number.parseInt(product.compareAtPrice.replace(/[^\d]/g, ""), 10)
    : 0
  return price !== null && compare > price
}

/** Every option value a product matches, per group. */
function productValues(product: ProductCard): Record<FilterGroupId, string[]> {
  const price = priceOf(product)
  const band = price === null ? undefined : PRICE_BANDS.find((b) => price >= b.min && price < b.max)
  const edits = [product.badge?.trim().toUpperCase(), isOnSale(product) ? "SALE" : undefined].filter(
    (value): value is string => Boolean(value),
  )

  return {
    category: product.category?.name ? [product.category.name.trim().toUpperCase()] : [],
    price: band ? [band.value] : [],
    color: product.filterColors ?? [],
    size: (product.filterSizes ?? []).map((size) => size.toUpperCase()),
    edits: Array.from(new Set(edits)),
  }
}

/** Numbers first in numeric order (28, 30, 32), then letter sizes in wear order. */
const LETTER_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"]
function compareSizes(a: string, b: string) {
  const na = Number.parseFloat(a)
  const nb = Number.parseFloat(b)
  if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb
  if (Number.isFinite(na)) return -1
  if (Number.isFinite(nb)) return 1
  const la = LETTER_SIZES.indexOf(a)
  const lb = LETTER_SIZES.indexOf(b)
  if (la !== -1 && lb !== -1) return la - lb
  return a.localeCompare(b)
}

const GROUP_LABELS: Record<FilterGroupId, string> = {
  category: "CATEGORY",
  price: "PRICE",
  color: "COLOR",
  size: "SIZE",
  edits: "EDITS",
}

export const FILTER_GROUP_ORDER: FilterGroupId[] = ["category", "price", "color", "size", "edits"]

export function buildFilterGroups(products: ProductCard[]): FilterGroup[] {
  const counts = Object.fromEntries(FILTER_GROUP_ORDER.map((id) => [id, new Map<string, number>()])) as Record<
    FilterGroupId,
    Map<string, number>
  >

  for (const product of products) {
    const values = productValues(product)
    for (const id of FILTER_GROUP_ORDER) {
      for (const value of values[id]) counts[id].set(value, (counts[id].get(value) ?? 0) + 1)
    }
  }

  return FILTER_GROUP_ORDER.map((id) => {
    const entries = Array.from(counts[id].entries())
    let options: FilterOption[]

    if (id === "price") {
      options = PRICE_BANDS.filter((band) => counts.price.has(band.value)).map((band) => ({
        value: band.value,
        label: band.label.toUpperCase(),
        count: counts.price.get(band.value) ?? 0,
      }))
    } else {
      if (id === "size") entries.sort(([a], [b]) => compareSizes(a, b))
      else entries.sort(([a], [b]) => a.localeCompare(b))
      options = entries.map(([value, count]) => ({ value, label: value, count }))
    }

    return { id, label: GROUP_LABELS[id], options }
  }).filter((group) => group.options.length > 0)
}

export function applyFilters(products: ProductCard[], selected: SelectedFilters): ProductCard[] {
  const active = FILTER_GROUP_ORDER.filter((id) => (selected[id]?.length ?? 0) > 0)
  if (active.length === 0) return products

  return products.filter((product) => {
    const values = productValues(product)
    return active.every((id) => selected[id]!.some((value) => values[id].includes(value)))
  })
}

export function countSelected(selected: SelectedFilters) {
  return FILTER_GROUP_ORDER.reduce((total, id) => total + (selected[id]?.length ?? 0), 0)
}
