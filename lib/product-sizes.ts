/** Sizes are supplied by variants; numeric sizes sort naturally, including new values such as 26. */
export function sortSizes(sizes: readonly string[]) {
  const alpha = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"]
  return [...new Set(sizes.map((size) => size.trim().toUpperCase()).filter(Boolean))].sort((a, b) => {
    const ai = alpha.indexOf(a), bi = alpha.indexOf(b)
    return ai >= 0 && bi >= 0 ? ai - bi : a.localeCompare(b, "en", { numeric: true })
  })
}
