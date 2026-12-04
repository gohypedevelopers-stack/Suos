import "server-only"

import { requirePermission } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"
import type { CartOfferMilestone } from "@/lib/server/dal/discounts"

const KEY = "cartOfferBar"

export async function getCartOfferBarConfig(): Promise<CartOfferMilestone[]> {
  try {
    const row = await getPrisma().siteContent.findUnique({ where: { key: KEY }, select: { value: true } })
    if (!row?.value || !Array.isArray(row.value)) return []
    return (row.value as Array<Record<string, unknown>>)
      .filter((m) => typeof m.amount === "number" && m.amount > 0)
      .map((m) => ({
        amount: m.amount as number,
        label: (m.label as string) || `SHOP ₹${Math.round(m.amount as number).toLocaleString("en-IN")}`,
        reward: (m.reward as string) || "DISCOUNT",
        discountCode: (m.discountCode as string) || null,
      }))
  } catch {
    return []
  }
}

export async function saveCartOfferBarConfig(milestones: CartOfferMilestone[]): Promise<void> {
  await requirePermission("discounts.manage")
  const sorted = milestones.filter((m) => m.amount > 0).sort((a, b) => a.amount - b.amount)
  const jsonValue = JSON.parse(JSON.stringify(sorted))
  await getPrisma().siteContent.upsert({
    where: { key: KEY },
    create: { key: KEY, value: jsonValue },
    update: { value: jsonValue },
  })
}
