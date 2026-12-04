import { AllFiltersSheet } from "@/components/collection/AllFiltersSheet"
import { CollectionFilters } from "@/components/collection/CollectionFilters"
import { CollectionSortDropdown } from "@/components/collection/CollectionSortDropdown"
import { FilteredItemCount } from "@/components/collection/FilteredListing"
import type { SortValue } from "@/components/collection/productSort"

export function CollectionHeader({
  title = "Men's Clothing",
  mobileLabel,
  itemCount,
  description,
  sort,
}: {
  title?: string
  /** Left label of the phone toolbar (Figma: "All Items"); defaults to the title. */
  mobileLabel?: string
  itemCount?: number
  description?: string | null
  sort?: SortValue
}) {
  return (
    <header className="w-full">
      {/* Phones (Figma): one row, label on the left, "Filter & Sort" on the right. */}
      <div className="flex items-center justify-between gap-4 md:hidden">
        <h1 className="min-w-0 truncate text-[16px] font-normal leading-none text-ink-400">{mobileLabel ?? title}</h1>
        <AllFiltersSheet variant="toolbar" sort={sort} />
      </div>

      {/* Tablets and desktops: title, count, sort and the filter buttons. */}
      <div className="hidden md:block">
        <h1 className="type-title text-black">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-[13px] font-normal leading-[1.4] text-black/60 sm:text-[14px]">
            {description}
          </p>
        ) : null}

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-[13px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-black sm:text-[16px]">
            {itemCount !== undefined ? (
              <>
                <FilteredItemCount total={itemCount} />
                <span aria-hidden="true" className="h-3.5 w-px bg-black/25" />
              </>
            ) : null}
            <CollectionSortDropdown value={sort} />
          </div>

          <CollectionFilters />
        </div>
      </div>
    </header>
  )
}
