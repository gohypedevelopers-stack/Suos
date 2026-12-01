import "server-only"

import type { Prisma } from "@/generated/prisma/client"
import { assertPermission, requirePermission } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"
import { homeCustomSectionsSchema, type HomeCustomSection } from "@/lib/home-sections"

/**
 * Stored in the site_content table under its own key (not part of Website
 * content, so it follows the banner permissions instead of content ones).
 */
const STORAGE_KEY = "homeCustomSections"

async function readStored(): Promise<HomeCustomSection[]> {
  const row = await getPrisma().siteContent.findUnique({ where: { key: STORAGE_KEY }, select: { value: true } })
  if (!row) return []
  const parsed = homeCustomSectionsSchema.safeParse(row.value)
  return parsed.success ? parsed.data : []
}

/** For the storefront: a database problem just hides custom sections. */
export async function getHomeCustomSections(): Promise<HomeCustomSection[]> {
  try {
    return await readStored()
  } catch (error) {
    console.error("[home-sections] falling back to none", error)
    return []
  }
}

export async function getHomeCustomSectionsForAdmin(): Promise<HomeCustomSection[]> {
  await requirePermission("banners.view")
  return readStored()
}

export async function saveHomeCustomSections(sections: HomeCustomSection[]) {
  const user = await assertPermission("banners.manage")
  const value = sections as unknown as Prisma.InputJsonValue
  await getPrisma().siteContent.upsert({
    where: { key: STORAGE_KEY },
    create: { key: STORAGE_KEY, value, updatedById: user.id },
    update: { value, updatedById: user.id },
  })
}
