import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const PRODUCT_REDIRECTS: Record<string, string> = {
  "/products/fade-out-bootcut-jeans": "/products/fade-out-bootcut-jeans-men",
  "/products/ink-blue-bootcut-jeans": "/products/ink-blue-bootcut-jeans-men",
  "/products/faded-years-bootcut-jeans": "/products/faded-years-bootcut-jeans-men",
  "/products/rugged-blue-bootcut-jeans": "/products/rugged-blue-bootcut-jeans-men",
  "/products/stone-cold-bootcut-jeans": "/products/stone-cold-bootcut-jeans-men",
  "/products/worn-grey-bootcut-jeans": "/products/worn-grey-bootcut-jeans-men",
  "/products/midnight-black-bootcut-jeans": "/products/midnight-black-bootcut-jeans-men",
  "/products/raw-blue-bootcut-jeans": "/products/raw-blue-bootcut-jeans-men",
  "/products/blackout-straight-fit-jeans": "/products/blackout-straight-fit-jeans-men",
  "/products/faded-blue-straight-fit-jeans": "/products/faded-blue-straight-fit-jeans-men",
  "/products/ice-blue-straight-fit-jeans": "/products/ice-blue-straight-fit-jeans-men",
  "/products/rugged-blue-straight-fit-jeans": "/products/rugged-blue-straight-fit-jeans-men",
  "/products/faded-years-straight-fit-jeans": "/products/faded-years-straight-fit-jeans-men",
  "/products/ink-blue-straight-fit-jeans": "/products/ink-blue-straight-fit-jeans-men",
  "/products/stone-cold-straight-fit-jeans": "/products/stone-cold-straight-fit-jeans-men",
  "/products/worn-grey-straight-fit-jeans": "/products/worn-grey-straight-fit-jeans-men",
  "/products/raw-blue-straight-fit-jeans": "/products/raw-blue-straight-fit-jeans-men",
  "/products/midnight-black-straight-fit-jeans": "/products/midnight-black-straight-fit-jeans-men",
  "/products/blackout-regular-fit-jeans": "/products/blackout-regular-fit-jeans-men",
  "/products/faded-blue-regular-fit-jeans": "/products/faded-blue-regular-fit-jeans-men",
  "/products/ice-blue-regular-fit-jeans": "/products/ice-blue-regular-fit-jeans-men",
  "/products/rugged-blue-regular-fit-jeans": "/products/rugged-blue-regular-fit-jeans-men",
  "/products/faded-years-regular-fit-jeans": "/products/faded-years-regular-fit-jeans-men",
  "/products/stone-cold-regular-fit-jeans": "/products/stone-cold-regular-fit-jeans-men",
  "/products/worn-grey-regular-fit-jeans": "/products/worn-grey-regular-fit-jeans-men",
  "/products/raw-blue-regular-fit-jeans": "/products/raw-blue-regular-fit-jeans-men",
  "/products/midnight-black-regular-fit-jeans": "/products/midnight-black-regular-fit-jeans-men",
  "/products/ink-blue-regular-fit-jeans": "/products/ink-blue-regular-fit-jeans-men",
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
