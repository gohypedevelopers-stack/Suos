import { NextResponse } from "next/server"

import { parseProductPageContent } from "@/lib/product-page-content"
import { getPrisma } from "@/lib/server/db"
import { getSiteUrl } from "@/lib/server/env"

export const dynamic = "force-dynamic"

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

function resolveImageUrl(objectKey: string, siteUrl: string): string | null {
  if (objectKey.startsWith("http://") || objectKey.startsWith("https://")) {
    return objectKey
  }
  if (objectKey.startsWith("/")) {
    return `${siteUrl}${objectKey}`
  }
  if (objectKey.startsWith("uploads/")) {
    return `${siteUrl}/${objectKey}`
  }
  const baseUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "")
  return baseUrl ? `${baseUrl}/${objectKey}` : null
}

/**
 * Google Merchant Center RSS 2.0 product feed for free Google Shopping listings.
 * Spec: brand=SUOS, identifier_exists=no, gender=male, age_group=adult,
 * google_product_category=Apparel & Accessories > Clothing > Pants, condition=new.
 */
export async function GET() {
  const siteUrl = getSiteUrl()
  const prisma = getPrisma()

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { updatedAt: "desc" },
    include: {
      images: { orderBy: { position: "asc" }, select: { objectKey: true } },
      variants: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          sku: true,
          title: true,
          price: true,
          compareAtPrice: true,
          inventoryQuantity: true,
        },
      },
    },
  })

  const items: string[] = []

  for (const product of products) {
    const content = parseProductPageContent(product.pageContent)
    const link = `${siteUrl}/products/${product.slug}`
    const primaryImage = product.images[0]
      ? resolveImageUrl(product.images[0].objectKey, siteUrl)
      : null
    const additionalImages = product.images
      .slice(1, 10)
      .map((img) => resolveImageUrl(img.objectKey, siteUrl))
      .filter((url): url is string => Boolean(url))
    const description =
      content.seoDescription ||
      product.description ||
      `${product.title} by SUOS. Made in India.`
    const color = content.colourName || ""

    for (const variant of product.variants) {
      const price = Number(variant.price)
      if (!Number.isFinite(price) || price <= 0) continue

      const availability = variant.inventoryQuantity > 0 ? "in_stock" : "out_of_stock"
      const title =
        variant.title && variant.title !== "Default"
          ? `${product.title} - Size ${variant.title}`
          : product.title

      const xmlLines = [
        "    <item>",
        `      <g:id>${escapeXml(variant.sku || variant.id)}</g:id>`,
        `      <g:item_group_id>${escapeXml(product.id)}</g:item_group_id>`,
        `      <g:title>${escapeXml(title)}</g:title>`,
        `      <g:description>${escapeXml(description)}</g:description>`,
        `      <g:link>${escapeXml(link)}</g:link>`,
        primaryImage ? `      <g:image_link>${escapeXml(primaryImage)}</g:image_link>` : null,
        ...additionalImages.map(
          (img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`,
        ),
        `      <g:availability>${availability}</g:availability>`,
        `      <g:price>${price.toFixed(2)} INR</g:price>`,
        variant.compareAtPrice && Number(variant.compareAtPrice) > price
          ? `      <g:sale_price>${price.toFixed(2)} INR</g:sale_price>`
          : null,
        "      <g:brand>SUOS</g:brand>",
        "      <g:identifier_exists>no</g:identifier_exists>",
        "      <g:condition>new</g:condition>",
        "      <g:gender>male</g:gender>",
        "      <g:age_group>adult</g:age_group>",
        "      <g:google_product_category>Apparel &amp; Accessories &gt; Clothing &gt; Pants</g:google_product_category>",
        color ? `      <g:color>${escapeXml(color)}</g:color>` : null,
        variant.title && variant.title !== "Default"
          ? `      <g:size>${escapeXml(variant.title)}</g:size>`
          : null,
        "    </item>",
      ].filter((line): line is string => line !== null)

      items.push(xmlLines.join("\n"))
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "  <channel>",
    "    <title>SUOS Product Feed</title>",
    `    <link>${escapeXml(siteUrl)}</link>`,
    "    <description>SUOS men's jeans catalogue for Google Merchant Center.</description>",
    items.join("\n"),
    "  </channel>",
    "</rss>",
  ].join("\n")

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  })
}
