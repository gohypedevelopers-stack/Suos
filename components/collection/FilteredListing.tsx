"use client"

import type { ReactNode } from "react"

import { CollectionGrid, type EditorialImage } from "@/components/collection/CollectionGrid"
import { useProductFilters } from "@/components/collection/ProductFiltersContext"
import type { ProductCard } from "@/components/home/TrendingSection"

/** "12 ITEMS": the count after the selected filters. */
export function FilteredItemCount({ total }: { total: number }) {
  const filters = useProductFilters()
  const count = filters ? filters.filteredProducts.length : total
  return (
    <span className="text-black/60 tabular-nums">
      {count} {count === 1 ? "ITEM" : "ITEMS"}
    </span>
  )
}

/** The product grid, showing only products that match the selected filters. */
export function FilteredGrid({
  products,
  sortKey,
  editorialImages,
  emptyState,
}: {
  products: ProductCard[]
  sortKey: string
  editorialImages?: EditorialImage[]
  emptyState?: ReactNode
}) {
  const filters = useProductFilters()
  const visible = filters ? filters.filteredProducts : products

  if (products.length === 0) return <>{emptyState}</>

  if (visible.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-[14px] uppercase leading-[1.4] tracking-[0.04em] text-black/55">
          No products match these filters.
        </p>
        <button
          type="button"
          onClick={() => filters?.clearAll()}
          className="cursor-pointer text-[14px] text-black underline underline-offset-[5px] transition-opacity hover:opacity-70"
        >
          Clear all filters
        </button>
      </div>
    )
  }

  // Editorial tiles only make sense alongside the full, unfiltered grid.
  const isFiltered = Boolean(filters && filters.selectedCount > 0)
  const filterKey = filters ? JSON.stringify(filters.selected) : ""

  return (
    <CollectionGrid
      // Remount on sort / filter change so pagination resets.
      key={`${sortKey}|${filterKey}`}
      products={visible}
      editorialImages={isFiltered ? [] : editorialImages}
    />
  )
}
