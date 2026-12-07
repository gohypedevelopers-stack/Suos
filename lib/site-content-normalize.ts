/** Migrate known legacy contact text and menu destinations when reading saved CMS content. */
export function normalizeLegacyContent(value: unknown): unknown {
  if (typeof value === "string") return value.replace(/support@suosindia\.in/gi, "info@suos.in")
  if (Array.isArray(value)) return value.map(normalizeLegacyContent)
  if (!value || typeof value !== "object") return value
  const result = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeLegacyContent(item)]))
  const label = typeof result.label === "string" ? result.label.toLowerCase().trim() : ""
  if (["/shop", "/shop?filter=bestsellers", "/shop?filter=new"].includes(String(result.href))) {
    if (label === "bestsellers") result.href = "/bestsellers"
    if (label === "new arrivals") result.href = "/new-arrivals"
  }
  if (["/shop", "/shop?filter=bestsellers"].includes(String(result.bestsellersHref))) result.bestsellersHref = "/bestsellers"
  return result
}
