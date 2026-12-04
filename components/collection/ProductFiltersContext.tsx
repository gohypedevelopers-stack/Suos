"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"

import {
  applyFilters,
  buildFilterGroups,
  countSelected,
  type FilterGroup,
  type FilterGroupId,
  type SelectedFilters,
} from "@/components/collection/productFilters"
import type { ProductCard } from "@/components/home/TrendingSection"

type ProductFiltersValue = {
  /** Filter groups and options built from this page's products. */
  groups: FilterGroup[]
  selected: SelectedFilters
  selectedCount: number
  /** Products left after the selected filters. */
  filteredProducts: ProductCard[]
  isSelected: (group: FilterGroupId, value: string) => boolean
  setOption: (group: FilterGroupId, value: string, checked: boolean) => void
  clearGroup: (group: FilterGroupId) => void
  clearAll: () => void
}

const ProductFiltersContext = createContext<ProductFiltersValue | null>(null)

export function ProductFiltersProvider({ products, children }: { products: ProductCard[]; children: ReactNode }) {
  const [selected, setSelected] = useState<SelectedFilters>({})
  const groups = useMemo(() => buildFilterGroups(products), [products])
  const filteredProducts = useMemo(() => applyFilters(products, selected), [products, selected])

  const setOption = useCallback((group: FilterGroupId, value: string, checked: boolean) => {
    setSelected((current) => {
      const values = new Set(current[group] ?? [])
      if (checked) values.add(value)
      else values.delete(value)
      return { ...current, [group]: Array.from(values) }
    })
  }, [])

  const clearGroup = useCallback((group: FilterGroupId) => {
    setSelected((current) => ({ ...current, [group]: [] }))
  }, [])

  const clearAll = useCallback(() => setSelected({}), [])

  const value = useMemo<ProductFiltersValue>(
    () => ({
      groups,
      selected,
      selectedCount: countSelected(selected),
      filteredProducts,
      isSelected: (group, option) => selected[group]?.includes(option) ?? false,
      setOption,
      clearGroup,
      clearAll,
    }),
    [groups, selected, filteredProducts, setOption, clearGroup, clearAll],
  )

  return <ProductFiltersContext.Provider value={value}>{children}</ProductFiltersContext.Provider>
}

export function useProductFilters() {
  return useContext(ProductFiltersContext)
}
