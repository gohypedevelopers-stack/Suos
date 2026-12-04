"use client"

import { AllFiltersSheet, CollectionFilterDropdown } from "@/components/collection/AllFiltersSheet"
import type { FilterGroupId } from "@/components/collection/productFilters"

/** Quick filters shown as buttons; the rest (e.g. EDITS) live in ALL FILTERS. */
const quickFilters: FilterGroupId[] = ["category", "price", "color", "size"]

export function CollectionFilters() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px] leading-[1.4] tracking-[0.04em] sm:gap-2.5 sm:text-[14px]">
      {quickFilters.map((groupId) => (
        <CollectionFilterDropdown key={groupId} groupId={groupId} />
      ))}
      <AllFiltersSheet />
    </div>
  )
}
