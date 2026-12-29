import { z } from "zod"

export const collectionImageObjectKeySchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (key) =>
      key.startsWith("/") ||
      key.startsWith("uploads/") ||
      key.startsWith("collections/") ||
      key.startsWith("images/") ||
      key.startsWith("home-page-content/") ||
      /^(?:collections|uploads\/collections)\/\d{4}\/[0-9a-f-]{36}\.(?:avif|jpg|png|webp)$/i.test(key) ||
      /\.(?:avif|jpg|jpeg|png|webp|svg)$/i.test(key),
    "Invalid collection image key",
  )

// An empty link means "no link"; otherwise a site path or a full URL.
const collectionLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine((href) => href === "" || href.startsWith("/") || /^https?:\/\//.test(href), "Use a link like /collections/originals or https://…")
  .default("")

export const collectionPageImageSchema = z.object({
  objectKey: collectionImageObjectKeySchema,
  alt: z.string().trim().max(300).default(""),
  href: collectionLinkSchema,
  /** Text under a grid photo; empty shows the linked product's name and price. */
  caption: z.string().trim().max(120).default(""),
})

export const collectionFaqSchema = z.object({
  question: z.string().trim().min(1, "Enter a question.").max(300),
  answer: z.string().trim().min(1, "Enter an answer.").max(2000),
})

/** Images and SEO content on the collection page beyond the hero. */
export const collectionPageContentSchema = z.object({
  shopBlock: z.object({
    heading: z.string().trim().max(180).default(""),
    buttonText: z.string().trim().max(80).default(""),
    buttonLink: collectionLinkSchema,
  }).optional(),
  editorialImages: z.array(collectionPageImageSchema).max(6, "Add up to 6 grid images.").default([]),
  banner: collectionPageImageSchema.nullable().default(null),
  // Step 3 SEO fields
  seoTitle: z.string().trim().max(160).default(""),
  seoDescription: z.string().trim().max(320).default(""),
  introText: z.string().trim().max(1000).default(""),
  seoText: z.string().trim().max(50_000).default(""),
  faqs: z.array(collectionFaqSchema).max(30).default([]),
  showInCollections: z.boolean().default(true),
})

export type CollectionFaq = z.infer<typeof collectionFaqSchema>
export type CollectionPageImage = z.infer<typeof collectionPageImageSchema>
export type CollectionPageContent = z.infer<typeof collectionPageContentSchema>

const EMPTY_PAGE_CONTENT: CollectionPageContent = {
  editorialImages: [],
  banner: null,
  seoTitle: "",
  seoDescription: "",
  introText: "",
  seoText: "",
  faqs: [],
  showInCollections: true,
}

/** Reads the stored JSON, falling back to "automatic" for missing or older data. */
export function parseCollectionPageContent(value: unknown): CollectionPageContent {
  const result = collectionPageContentSchema.safeParse(value ?? {})
  return result.success ? result.data : { ...EMPTY_PAGE_CONTENT }
}

export const collectionInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a collection title.").max(120),
  slug: z.string().trim().max(180).default(""),
  description: z.string().trim().max(2_000).default(""),
  isPublished: z.boolean().default(false),
  imageObjectKey: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    collectionImageObjectKeySchema.nullable().optional(),
  ),
  imageAltText: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(300).nullable().optional(),
  ),
  pageContent: collectionPageContentSchema.default({ ...EMPTY_PAGE_CONTENT }),
  productIds: z
    .array(z.string().trim().min(1))
    .max(500, "A collection can contain at most 500 products.")
    .default([])
    .transform((ids) => [...new Set(ids)]),
})

export type CollectionInput = z.infer<typeof collectionInputSchema>
