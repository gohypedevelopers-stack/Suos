/** Literal, all-word matching; spelling suggestions are offered separately. */
export function normalizeSearch(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}

export function catalogMatchScore(query: string, shortName: string, title: string, fields: string[] = []): number {
  const normalized = normalizeSearch(query)
  if (!normalized) return 0
  const name = normalizeSearch(shortName)
  const headline = normalizeSearch(title)
  const words = normalizeSearch([shortName, title, ...fields].join(" ")).split(" ")
  const tokens = normalized.split(" ")
  if (!tokens.every((token) => words.some((word) => word.startsWith(token)))) return 0
  if (name === normalized) return 1000
  if (headline === normalized) return 900
  if (name.includes(normalized)) return 800
  if (headline.includes(normalized)) return 700
  return 100 + tokens.filter((token) => name.split(" ").some((word) => word.startsWith(token))).length
}
