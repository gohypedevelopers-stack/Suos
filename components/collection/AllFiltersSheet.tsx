"use client"

import {
  type ComponentProps,
  type ComponentType,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"

import { AnimatedDropdown, dropdownItemClass, dropdownItemStyle } from "@/components/collection/AnimatedDropdown"
import { useProductFilters } from "@/components/collection/ProductFiltersContext"
import type { FilterGroup, FilterGroupId } from "@/components/collection/productFilters"
import { sortOptions, type SortValue } from "@/components/collection/productSort"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

/** How long a filter section takes to open or close. */
const ACCORDION_MS = 320

/** "BLUE (12)": option label with how many products on the page match it. */
function optionText(label: string, count: number) {
  return `${label} (${String(count).padStart(2, "0")})`
}

function FilterGroupSection({
  group,
  defaultOpen,
  scrollContainerRef,
}: {
  group: FilterGroup
  defaultOpen: boolean
  /** The panel's scrolling area, so an opened section can glide into view. */
  scrollContainerRef?: RefObject<HTMLDivElement | null>
}) {
  const filters = useProductFilters()
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const sectionRef = useRef<HTMLDivElement>(null)
  const optionsRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const selectedInGroup = filters?.selected[group.id]?.length ?? 0

  // After a section opens, scroll the panel just enough to show all of it
  // (e.g. PRICE at the bottom of the list), without jumping past its heading.
  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => {
      const container = scrollContainerRef?.current
      const section = sectionRef.current
      if (!container || !section) return
      const containerBox = container.getBoundingClientRect()
      const sectionTop = section.getBoundingClientRect().top
      // Measure the fully open height now, so the scroll runs alongside the
      // opening animation instead of waiting for it.
      const header = section.firstElementChild as HTMLElement | null
      const openHeight = (header?.offsetHeight ?? 0) + (optionsRef.current?.scrollHeight ?? 0)
      const overflowBelow = sectionTop + openHeight - containerBox.bottom
      if (overflowBelow <= 0) return
      const roomAbove = sectionTop - containerBox.top
      container.scrollBy({ top: Math.min(overflowBelow + 8, roomAbove), behavior: "smooth" })
    }, 40)
    return () => window.clearTimeout(timer)
  }, [isOpen, scrollContainerRef])

  return (
    <div ref={sectionRef} className="border-b border-white/20">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-[64px] w-full cursor-pointer items-center justify-between text-left text-[14px] font-normal uppercase leading-[1.4] tracking-[0.04em] outline-none transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.08]"
      >
        <span>
          {group.label}
          {selectedInGroup > 0 ? <span className="ml-2 text-white/55">({selectedInGroup})</span> : null}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 stroke-[2] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {/* Height animates from 0 to auto via grid rows; options fade and rise in. */}
      <div
        id={panelId}
        role="region"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={cn(
          "grid will-change-[grid-template-rows] transition-[grid-template-rows] ease-[cubic-bezier(0.16,1,0.3,1)]",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
        style={{ transitionDuration: `${ACCORDION_MS}ms` }}
      >
        <div className="min-h-0 overflow-hidden">
          <div ref={optionsRef} className="space-y-3.5 pb-7">
            {group.options.map((option, index) => {
              const checkboxId = `filter-${group.id}-${option.value}`

              return (
                <label
                  key={option.value}
                  htmlFor={checkboxId}
                  className={cn(
                    "flex w-fit cursor-pointer items-center gap-3 text-[13px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-white transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                    isOpen ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0",
                  )}
                  style={{ transitionDelay: isOpen ? `${80 + index * 35}ms` : "0ms" }}
                >
                  <Checkbox
                    id={checkboxId}
                    checked={filters?.isSelected(group.id, option.value) ?? false}
                    onCheckedChange={(checked) => filters?.setOption(group.id, option.value, checked === true)}
                    className="size-[18px] rounded-none border-white bg-black shadow-none transition-colors duration-150 focus-visible:border-white focus-visible:ring-2 focus-visible:ring-white/60 dark:bg-black data-checked:border-white data-checked:bg-black data-checked:text-white dark:data-checked:bg-black"
                  />
                  <span>{optionText(option.label, option.count)}</span>
                </label>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Figma "Filter & Sort" icon: two sliders. */
function FilterSortIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 12" fill="none" aria-hidden="true" className={className}>
      <path d="M0 3h20M0 9h20" stroke="currentColor" strokeWidth="1" />
      <circle cx="13.5" cy="3" r="2.4" fill="white" stroke="currentColor" strokeWidth="1" />
      <circle cx="6.5" cy="9" r="2.4" fill="white" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

/** Sort options inside the panel (phones have no separate sort dropdown). */
function SortSection({ value }: { value: SortValue }) {
  const router = useRouter()
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(true)
  const [selected, setSelected] = useState<SortValue>(value)
  const panelId = useId()

  const choose = (next: SortValue) => {
    setSelected(next)
    const params = new URLSearchParams(window.location.search)
    if (next === "featured") params.delete("sort")
    else params.set("sort", next)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return (
    <div className="border-b border-white/20">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-[64px] w-full cursor-pointer items-center justify-between text-left text-[14px] font-normal uppercase leading-[1.4] tracking-[0.04em] outline-none transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.08]"
      >
        <span>SORT BY</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 stroke-[2] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <div
        id={panelId}
        role="radiogroup"
        aria-label="Sort products"
        inert={!isOpen}
        className={cn(
          "grid will-change-[grid-template-rows] transition-[grid-template-rows] ease-[cubic-bezier(0.16,1,0.3,1)]",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
        style={{ transitionDuration: `${ACCORDION_MS}ms` }}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3.5 pb-7">
            {sortOptions.map((option, index) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected === option.value}
                onClick={() => choose(option.value)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between text-left text-[13px] uppercase leading-[1.4] tracking-[0.04em] text-white transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-75",
                  isOpen ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0",
                )}
                style={{ transitionDelay: isOpen ? `${80 + index * 35}ms` : "0ms" }}
              >
                <span>{option.label}</span>
                {selected === option.value ? <Check aria-hidden="true" className="size-4 stroke-[1.75]" /> : null}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function FilterTrigger({
  label,
  Icon,
  className,
  iconClassName,
  ...buttonProps
}: {
  label: string
  Icon: ComponentType<{ className?: string }>
  iconClassName?: string
} & ComponentProps<"button">) {
  return (
    <button
      {...buttonProps}
      type="button"
      className={cn(
        "inline-flex h-[42px] cursor-pointer items-center justify-between gap-3 border border-black bg-white px-4 text-[13px] font-normal uppercase tracking-[0.08em] transition-colors duration-200 hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
        className,
      )}
    >
      <span>{label}</span>
      <Icon className={cn("size-4 shrink-0 stroke-[1.9]", iconClassName)} />
    </button>
  )
}

/**
 * The filter side panel. `variant="toolbar"` is the phone trigger from Figma
 * ("Filter & Sort" with a slider icon) and adds the sort options to the panel.
 */
export function AllFiltersSheet({
  variant = "button",
  sort,
}: {
  variant?: "button" | "toolbar"
  /** Current sort; when given, the panel also offers sorting. */
  sort?: SortValue
}) {
  const filters = useProductFilters()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  if (!filters) return null
  const showSort = variant === "toolbar"
  if (filters.groups.length === 0 && !showSort) return null

  const { groups, filteredProducts, selectedCount, clearAll } = filters

  return (
    <Sheet>
      <SheetTrigger asChild>
        {variant === "toolbar" ? (
          <button
            type="button"
            className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap text-[11px] font-normal leading-none text-black"
          >
            <FilterSortIcon className="h-[11px] w-[19px]" />
            <span>{selectedCount > 0 ? `Filter & Sort (${selectedCount})` : "Filter & Sort"}</span>
          </button>
        ) : (
          <FilterTrigger
            label={selectedCount > 0 ? `ALL FILTERS (${selectedCount})` : "ALL FILTERS"}
            Icon={SlidersHorizontal}
          />
        )}
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        overlayClassName="bg-black/55 duration-500 ease-out supports-backdrop-filter:backdrop-blur-[2px]"
        // Glides in from fully off-screen (not a short 40px hop), easing to a soft stop.
        className="gap-0 overflow-hidden border-l border-white/10 bg-black p-0 text-white shadow-[0_0_80px_rgba(0,0,0,0.45)] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] data-open:fade-in-100! data-closed:fade-out-100! data-closed:duration-300 data-closed:ease-[cubic-bezier(0.7,0,0.84,0)] data-[side=right]:data-open:slide-in-from-right! data-[side=right]:data-closed:slide-out-to-right!"
        style={{ width: "min(100vw, max(480px, 32vw))", maxWidth: "none" }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/15 px-6 py-5">
          <SheetTitle className="text-[14px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-white">
            {showSort ? "FILTER & SORT" : "FILTER"}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Refine the products by category, price, colour, size and edit.
          </SheetDescription>

          <SheetClose asChild>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-white/90 transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span>CLOSE</span>
              <X aria-hidden="true" className="size-4 stroke-2" />
            </button>
          </SheetClose>
        </div>

        <div ref={scrollContainerRef} className="filter-stagger filters-panel-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
          {showSort ? <SortSection value={sort ?? "featured"} /> : null}
          {groups.map((group, index) => (
            <FilterGroupSection
              key={group.id}
              group={group}
              defaultOpen={!showSort && index === 0}
              scrollContainerRef={scrollContainerRef}
            />
          ))}
        </div>

        <div className="shrink-0 border-t border-white/15 bg-black px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 text-center">
          <SheetClose asChild>
            <button
              type="button"
              className="flex h-12 w-full cursor-pointer items-center justify-center bg-white px-4 text-[14px] font-normal uppercase leading-none tracking-[0.04em] text-black transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              VIEW {filteredProducts.length} {filteredProducts.length === 1 ? "ITEM" : "ITEMS"}
            </button>
          </SheetClose>

          <button
            type="button"
            onClick={clearAll}
            className="mt-4 min-h-4 cursor-pointer text-[14px] font-normal leading-5 text-white underline underline-offset-[5px] transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={selectedCount === 0}
          >
            Clear all
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** One quick filter (CATEGORY, PRICE, COLOR, SIZE) above the grid. */
export function CollectionFilterDropdown({ groupId }: { groupId: FilterGroupId }) {
  const filters = useProductFilters()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false)
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const group = filters?.groups.find((item) => item.id === groupId)
  // Hidden when no product on the page has a value for this filter.
  if (!filters || !group) return null

  const selectedInGroup = filters.selected[group.id]?.length ?? 0

  return (
    <div ref={dropdownRef} className="relative">
      <FilterTrigger
        label={selectedInGroup > 0 ? `${group.label} (${selectedInGroup})` : group.label}
        Icon={ChevronDown}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((open) => !open)}
        className={isOpen ? "bg-black text-white" : ""}
        iconClassName={cn("transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]", isOpen && "rotate-180")}
      />

      <AnimatedDropdown
        open={isOpen}
        ariaLabel={`${group.label} filters`}
        className="left-0 top-[calc(100%+8px)] max-h-[min(420px,60vh)] min-w-[250px] overflow-y-auto overscroll-contain border border-black bg-white p-4 text-[13px] font-normal text-black shadow-[0_12px_28px_rgba(0,0,0,0.16)]"
      >
        <div className="mb-3 flex items-center justify-between border-b border-black/15 pb-3 font-normal uppercase tracking-[0.04em]">
          <span>{group.label}</span>
          <button
            type="button"
            onClick={() => filters.clearGroup(group.id)}
            className="cursor-pointer normal-case tracking-normal underline underline-offset-[5px] transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={selectedInGroup === 0}
          >
            Clear
          </button>
        </div>

        <div className="space-y-3">
          {group.options.map((option, index) => {
            const checkboxId = `quick-filter-${group.id}-${option.value}`

            return (
              <label
                key={option.value}
                htmlFor={checkboxId}
                className={cn("flex cursor-pointer items-center gap-3 font-normal uppercase leading-5", dropdownItemClass(isOpen))}
                style={dropdownItemStyle(isOpen, index)}
              >
                <Checkbox
                  id={checkboxId}
                  checked={filters.isSelected(group.id, option.value)}
                  onCheckedChange={(checked) => filters.setOption(group.id, option.value, checked === true)}
                  className="size-[18px] rounded-none border-black bg-white shadow-none transition-colors duration-150 data-checked:border-black data-checked:bg-black data-checked:text-white"
                />
                <span>{optionText(option.label, option.count)}</span>
              </label>
            )
          })}
        </div>
      </AnimatedDropdown>
    </div>
  )
}
