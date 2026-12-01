"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { homeCustomSectionsSchema } from "@/lib/home-sections"
import { permissionErrorMessage } from "@/lib/server/dal/auth"
import { saveHomeCustomSections } from "@/lib/server/dal/home-sections"

export async function saveHomeCustomSectionsAction(input: unknown) {
  const parsed = homeCustomSectionsSchema.safeParse(input)
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error)
    return {
      success: false as const,
      message: flat.formErrors[0] ?? Object.values(flat.fieldErrors).flat().find(Boolean) ?? parsed.error.issues[0]?.message ?? "Check the sections and try again.",
    }
  }

  try {
    await saveHomeCustomSections(parsed.data)
    revalidatePath("/")
    revalidatePath("/dashboard/banners")
    return { success: true as const }
  } catch (error) {
    const denied = permissionErrorMessage(error)
    if (denied) return { success: false as const, message: denied }
    console.error("[home-sections] save failed", error)
    return { success: false as const, message: "The sections could not be saved. Try again." }
  }
}
