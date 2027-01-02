import assert from "node:assert/strict"
import { test } from "node:test"
import { LEGACY_MEDIA_ORIGIN as old, PRODUCTION_MEDIA_ORIGIN as cdn, mediaUrl, mediaObjectUrl, normalizeMediaUrls } from "../lib/media-url"

test("legacy origin changes while every path, query, encoding and fragment byte survives", () => {
  const suffix = "/products/2026/a%20b%2Fc.webp?width=1200&v=2&v=3&name=a+b#zoom"
  assert.equal(mediaUrl(old + suffix), cdn + suffix)
  assert.equal(mediaUrl(old), cdn)
  assert.equal(mediaUrl(`${old}?v=1`), `${cdn}?v=1`)
})
test("unrelated URLs, local assets, blob previews and near-match hosts stay unchanged", () => {
  for (const value of ["/logo.svg", "uploads/local.jpg", "blob:https://suosindia.com/abc", "data:image/png;base64,abc", "https://example.com/a.jpg", `${old}.example.com/a.jpg`, `${old}@example.com/a.jpg`, `${cdn}/a.jpg?v=2`]) assert.equal(mediaUrl(value), value)
})
test("object keys resolve without duplicating absolute URLs or moving local uploads", () => {
  assert.equal(mediaObjectUrl("products/2026/a.jpg"), `${cdn}/products/2026/a.jpg`)
  assert.equal(mediaObjectUrl(`${old}/a.jpg`), `${cdn}/a.jpg`)
  assert.equal(mediaObjectUrl("uploads/products/a.jpg"), "/uploads/products/a.jpg")
  assert.equal(mediaObjectUrl("/images/a.jpg"), "/images/a.jpg")
  assert.equal(mediaObjectUrl(null), null)
  assert.equal(mediaObjectUrl(""), null)
})
test("nested CMS images, videos and mobile variants normalize without mutating their input", () => {
  const input = { slides: [{ image: `${old}/hero.webp`, mobileImage: `${old}/hero-mobile.webp`, video: `${old}/film.mp4?x=1` }], label: "unchanged", count: 1, optional: null }
  const result = normalizeMediaUrls(input)
  assert.equal(result.slides[0].video, `${cdn}/film.mp4?x=1`)
  assert.equal(result.slides[0].mobileImage, `${cdn}/hero-mobile.webp`)
  assert.equal(input.slides[0].image, `${old}/hero.webp`)
  assert.equal(result.count, 1)
  assert.equal(result.optional, null)
  assert.deepEqual(normalizeMediaUrls(result), result)
})
test("a public build-time origin can be pointed back to R2", () => {
  const previous = process.env.NEXT_PUBLIC_CDN_URL
  try {
    process.env.NEXT_PUBLIC_CDN_URL = `${old}/`
    assert.equal(mediaObjectUrl("products/a.jpg"), `${old}/products/a.jpg`)
    assert.equal(mediaUrl(`${old}/a.jpg`), `${old}/a.jpg`)
    assert.equal(mediaUrl(`${cdn}/a.jpg?v=2#zoom`), `${old}/a.jpg?v=2#zoom`)
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_CDN_URL
    else process.env.NEXT_PUBLIC_CDN_URL = previous
  }
})


test("database transform keeps object-key role mappings aligned and refuses collisions", async () => {
  const { migrateMedia } = await import("./lib/cdn-migration-transform")
  const input = { imageRoles: { [`${old}/a.jpg`]: "gallery" }, imageKey: `${old}/a.jpg`, local: "products/a.jpg" }
  assert.deepEqual(migrateMedia(input), { imageRoles: { [`${cdn}/a.jpg`]: "gallery" }, imageKey: `${cdn}/a.jpg`, local: "products/a.jpg" })
  assert.throws(() => migrateMedia({ [`${old}/a.jpg`]: 1, [`${cdn}/a.jpg`]: 2 }), /collision/)
  assert.equal(migrateMedia(`Text mentioning ${old}/a.jpg`), `Text mentioning ${old}/a.jpg`)
})
