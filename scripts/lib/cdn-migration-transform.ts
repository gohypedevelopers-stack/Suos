import { LEGACY_MEDIA_ORIGIN, PRODUCTION_MEDIA_ORIGIN } from "../../lib/media-url"

/** Fixed origins make the migration independent of runtime rollback settings. */
export function migrateMedia(value: unknown): unknown {
  if (typeof value === "string") {
    if (value === LEGACY_MEDIA_ORIGIN || (value.startsWith(LEGACY_MEDIA_ORIGIN) && /^[/?#]/.test(value.slice(LEGACY_MEDIA_ORIGIN.length)))) {
      return PRODUCTION_MEDIA_ORIGIN + value.slice(LEGACY_MEDIA_ORIGIN.length)
    }
    return value
  }
  if (Array.isArray(value)) return value.map(migrateMedia)
  if (value && typeof value === "object") {
    // Product imageRoles uses object keys as dictionary keys; migrate both consistently.
    const entries = Object.entries(value).map(([key, item]) => [migrateMedia(key) as string, migrateMedia(item)] as const)
    if (new Set(entries.map(([key]) => key)).size !== entries.length) throw new Error("Media key collision; review this JSON before migrating.")
    return Object.fromEntries(entries)
  }
  return value
}

