/** Public delivery only. Never use this origin for S3 API requests. */
export const LEGACY_MEDIA_ORIGIN = "https://pub-37131dddd8a34110bc9502c1574eb713.r2.dev"
export const PRODUCTION_MEDIA_ORIGIN = "https://cdn.suosindia.com"

export function mediaOrigin(): string {
  return (process.env.NEXT_PUBLIC_CDN_URL || PRODUCTION_MEDIA_ORIGIN).replace(/\/+$/, "")
}

/** Normalize only our two delivery origins; retain path/query/hash bytes, including on rollback. */
export function mediaUrl(value: string): string {
  for (const origin of [LEGACY_MEDIA_ORIGIN, PRODUCTION_MEDIA_ORIGIN]) {
    if (value === origin) return mediaOrigin()
    if (value.startsWith(origin) && /^[/?#]/.test(value.slice(origin.length))) {
      return mediaOrigin() + value.slice(origin.length)
    }
  }
  return value
}

/** Resolve stored object keys, retaining the existing local-upload convention. */
export function mediaObjectUrl(value: string | null | undefined): string | null {
  if (!value) return null
  if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(value)) return mediaUrl(value)
  if (value.startsWith("uploads/")) return `/${value}`
  return `${mediaOrigin()}/${value}`
}

/** CMS JSON only: rewrite URL values without changing object keys or other text. */
export function normalizeMediaUrls<T>(value: T): T {
  if (typeof value === "string") return mediaUrl(value) as T
  if (Array.isArray(value)) return value.map(normalizeMediaUrls) as T
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeMediaUrls(item)])) as T
  }
  return value
}
