import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const PRODUCT_REDIRECTS: Record<string, string> = {
  "/products/freedom-off-grid": "/products/off-grid-black-cargo-jeans",
  "/products/freedom-uncharted": "/products/uncharted-olive-cargo-jeans",
  "/products/timeless-graphite": "/products/graphite-black-straight-fit-jeans",
  "/products/timeless-cobalt": "/products/cobalt-blue-straight-fit-jeans",
  "/products/timeless-slate": "/products/slate-grey-straight-fit-jeans",
  "/products/timeless-obsidian": "/products/obsidian-black-straight-fit-jeans",
  "/products/timeless-indigo": "/products/indigo-blue-straight-fit-jeans",
  "/products/timeless-carbon": "/products/carbon-black-straight-fit-jeans",
  "/products/classic-graphite": "/products/graphite-black-bootcut-jeans",
  "/products/classic-cobalt": "/products/cobalt-blue-bootcut-jeans",
  "/products/classic-slate": "/products/slate-grey-bootcut-jeans",
  "/products/classic-obsidian": "/products/obsidian-black-bootcut-jeans",
  "/products/classic-indigo": "/products/indigo-blue-bootcut-jeans",
  "/products/classic-carbon": "/products/carbon-black-bootcut-jeans",
  "/products/classic-ice": "/products/ice-blue-bootcut-jeans",
  "/products/classic-shadow": "/products/shadow-black-bootcut-jeans",
  "/products/everyday-graphite": "/products/graphite-black-regular-fit-jeans",
  "/products/everyday-cobalt": "/products/cobalt-blue-regular-fit-jeans",
  "/products/everyday-slate": "/products/slate-grey-regular-fit-jeans",
  "/products/everyday-obsidian": "/products/obsidian-black-regular-fit-jeans",
  "/products/everyday-indigo": "/products/indigo-blue-regular-fit-jeans",
  "/products/everyday-carbon": "/products/carbon-black-regular-fit-jeans",
  "/products/everyday-ice": "/products/ice-blue-regular-fit-jeans",
  "/products/everyday-shadow": "/products/shadow-black-regular-fit-jeans",
  "/products/everyday-midnight": "/products/midnight-black-regular-fit-jeans",
  "/products/everyday-stone": "/products/stone-grey-regular-fit-jeans",
  "/products/freedom-terrain": "/products/terrain-brown-cargo-jeans",
  "/products/freedom-stealth": "/products/stealth-black-cargo-jeans",
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const redirectTo = PRODUCT_REDIRECTS[pathname]
  if (redirectTo) {
    const url = request.nextUrl.clone()
    url.pathname = redirectTo
    return NextResponse.redirect(url, 301)
  }
  return NextResponse.next()
}

export const config = {
  matcher: "/products/:slug*",
}
