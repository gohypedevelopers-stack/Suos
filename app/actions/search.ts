"use server"

import { listTrendingSearchTerms, searchCatalog, type SearchResponse } from "@/lib/server/dal/search"

export async function searchCatalogAction(query: string): Promise<SearchResponse> {
  try {
    return await searchCatalog(query)
  } catch (error) {
    console.error("Failed to search catalog:", error)
    return {
      query,
      suggestion: null,
      hasExactMatch: false,
      products: [],
      categories: [],
      collections: [],
      totalCount: 0,
    }
  }
}

/** Search panel chips when none are set in Website content → Navigation menu. */
export async function getTrendingSearchesAction(): Promise<string[]> {
  return listTrendingSearchTerms()
}
