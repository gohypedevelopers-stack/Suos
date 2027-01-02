import { loadEnvConfig } from "@next/env"
import { Client } from "pg"
import { writeFileSync, mkdirSync } from "node:fs"
import { mediaObjectUrl, PRODUCTION_MEDIA_ORIGIN } from "../lib/media-url"

loadEnvConfig(process.cwd(), true, { info() {}, error() {} })
async function main() {
  const db = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10_000 })
  await db.connect()
  const samples: Record<string, string> = {}
  let slug = ""
  try {
    await db.query("BEGIN READ ONLY")
    for (const [label, sql] of [
      ["product", 'SELECT "objectKey" AS value FROM product_images ORDER BY position LIMIT 1'],
      ["collection", 'SELECT "imageObjectKey" AS value FROM collections WHERE "imageObjectKey" IS NOT NULL LIMIT 1'],
      ["banner", 'SELECT "desktopImageKey" AS value FROM banners WHERE "isActive" = true LIMIT 1'],
    ]) {
      const result = await db.query(sql)
      const url = mediaObjectUrl(result.rows[0]?.value)
      if (url?.startsWith(PRODUCTION_MEDIA_ORIGIN)) samples[label] = url
    }
    const cms = await db.query('SELECT value FROM site_content UNION ALL SELECT "pageContent" FROM products WHERE "pageContent" IS NOT NULL UNION ALL SELECT "pageContent" FROM collections WHERE "pageContent" IS NOT NULL UNION ALL SELECT to_jsonb("desktopImageKey") FROM banners UNION ALL SELECT to_jsonb("mobileImageKey") FROM banners WHERE "mobileImageKey" IS NOT NULL')
    const visit = (value: unknown) => {
      if (typeof value === "string") {
        const url = mediaObjectUrl(value)
        if (url?.startsWith(PRODUCTION_MEDIA_ORIGIN) && /\.(mp4|webm)([?#]|$)/i.test(url) && !samples.video) samples.video = url
        if (url?.startsWith(PRODUCTION_MEDIA_ORIGIN) && /\.(avif|webp|png|jpe?g)([?#]|$)/i.test(url) && !samples.cms) samples.cms = url
      } else if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === "object") Object.values(value).forEach(visit)
    }
    cms.rows.forEach((row) => visit(row.value))
    const product = await db.query("SELECT slug FROM products WHERE status = 'ACTIVE' LIMIT 1")
    slug = product.rows[0]?.slug || ""
    await db.query("ROLLBACK")
  } finally { await db.end() }
  const checks = []
  for (const [kind, url] of Object.entries(samples)) {
    const requests = []
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) })
      requests.push({ status: response.status, cache: response.headers.get("cf-cache-status"), type: response.headers.get("content-type") })
      // Drain images to warm the cache; video playback/range is tested separately.
      if (kind === "video") await response.body?.cancel()
      else await response.arrayBuffer()
    }
    if (kind === "video") {
      const response = await fetch(url, { headers: { Range: "bytes=0-1023" }, signal: AbortSignal.timeout(30_000) })
      requests.push({ status: response.status, cache: response.headers.get("cf-cache-status"), type: response.headers.get("content-type") })
      await response.body?.cancel()
    }
    checks.push({ kind, url, requests })
    console.log(JSON.stringify(checks.at(-1)))
  }
  mkdirSync(".cdn-migration", { recursive: true })
  writeFileSync(".cdn-migration/cdn-checks.json", JSON.stringify({ slug, checks }, null, 2))
  if (!checks.length || checks.some((check) => check.requests[0].status !== 200 || !check.requests.some((request) => request.cache === "HIT"))) process.exitCode = 1
}
main().catch(() => { console.error("CDN verification failed; inspect connection and media availability."); process.exitCode = 1 })
