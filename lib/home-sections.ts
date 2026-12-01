import { z } from "zod"

/**
 * Custom homepage sections added from Banners: a full-width image/video, or a
 * split pair of two, placed after any built-in homepage section.
 */

/** Built-in homepage sections, top to bottom (app/page.tsx). Numbers match the Banners page. */
export const HOME_SLOTS = [
  { key: "hero", label: "01 · Hero slideshow" },
  { key: "split", label: "01B · Split pair" },
  { key: "trending", label: "Our Favourite (products)" },
  { key: "feature", label: "02 · Feature banner" },
  { key: "middle", label: "03 · Middle editorial banner" },
  { key: "denimCarousel", label: "04 · Denim cut showcase carousel" },
  { key: "editorial", label: "05 · Editorial 3-photo grid" },
  { key: "lookbook", label: "Lookbook carousel" },
  { key: "bottom", label: "06 · Bottom craftsmanship spotlight" },
  { key: "recommended", label: "You May Also Like (products)" },
  { key: "responsible", label: "Responsible denim (end of page)" },
] as const

export type HomeSlot = (typeof HOME_SLOTS)[number]["key"]
const slotKeys = HOME_SLOTS.map((slot) => slot.key) as [HomeSlot, ...HomeSlot[]]

export const HOME_SECTION_LAYOUTS = [
  { key: "single", label: "Full-width banner (1 image or video)", tiles: 1 },
  { key: "split", label: "Split banner (2 images or videos side by side)", tiles: 2 },
] as const
export type HomeSectionLayout = (typeof HOME_SECTION_LAYOUTS)[number]["key"]

export const tilesForLayout = (layout: HomeSectionLayout) => (layout === "split" ? 2 : 1)

/** Uploaded media URL: absolute https URL or a site path. */
const mediaUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => value === "" || value.startsWith("/") || /^https?:\/\//i.test(value), "Invalid media link.")

const link = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => value === "" || (value.startsWith("/") && !value.startsWith("//")) || /^https?:\/\//i.test(value),
    "Links must start with / (a page on this site) or https://",
  )

export const homeSectionTileSchema = z.object({
  /** Desktop (and default) image or video. */
  media: mediaUrl,
  /** Optional separate phone image or video. */
  mobileMedia: mediaUrl.default(""),
  title: z.string().trim().max(150).default(""),
  subtitle: z.string().trim().max(250).default(""),
  ctaText: z.string().trim().max(60).default(""),
  link: link.default(""),
})

export const homeCustomSectionSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    layout: z.enum(["single", "split"]),
    after: z.enum(slotKeys),
    isActive: z.boolean(),
    tiles: z.array(homeSectionTileSchema).min(1).max(2),
  })
  .refine((section) => section.tiles.length === tilesForLayout(section.layout), {
    message: "A split banner needs two tiles; a full-width banner needs one.",
  })

export const homeCustomSectionsSchema = z.array(homeCustomSectionSchema).max(30)

export type HomeSectionTile = z.infer<typeof homeSectionTileSchema>
export type HomeCustomSection = z.infer<typeof homeCustomSectionSchema>

export const emptyTile = (): HomeSectionTile => ({ media: "", mobileMedia: "", title: "", subtitle: "", ctaText: "", link: "" })

/** A section only shows on the site once it's switched on and every tile has media. */
export const isSectionLive = (section: HomeCustomSection) =>
  section.isActive && section.tiles.length === tilesForLayout(section.layout) && section.tiles.every((tile) => tile.media)
