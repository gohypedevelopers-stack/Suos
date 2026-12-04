"use server"

import { z } from "zod"

import { listCartRecommendations } from "@/lib/server/dal/products"

const cartIdsSchema = z.array(z.string().min(1).max(64)).max(50)

export type CartRecommendationItem = Awaited<ReturnType<typeof listCartRecommendations>>[number]

/** "You May Also Like" for the cart drawer, based on the products in the cart. */
export async function getCartRecommendationsAction(cartProductIds: unknown): Promise<CartRecommendationItem[]> {
  const parsed = cartIdsSchema.safeParse(cartProductIds)
  if (!parsed.success) return []

  try {
    return await listCartRecommendations(parsed.data)
  } catch (error) {
    console.error("[cart] recommendations failed", error)
    return []
  }
}
