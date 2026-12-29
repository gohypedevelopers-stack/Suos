import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Only redirect genuinely retired URLs to verified active product slugs.
// The active cargo jeans live at /products/freedom-off-grid and
// /products/freedom-uncharted, so redirecting those slugs caused 404s.
const PRODUCT_REDIRECTS: Record<string, string> = {
  "/products/off-grid-black-cargo-jeans": "/products/freedom-off-grid",
  "/products/uncharted-olive-cargo-jeans": "/products/freedom-uncharted",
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
