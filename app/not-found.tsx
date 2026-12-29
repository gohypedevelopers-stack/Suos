import Link from "next/link"

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100svh-var(--header-stack-height))] flex-1 flex-col items-center justify-center bg-white px-6 py-24 text-center text-black">
      <p className="text-[12px] uppercase tracking-[0.08em] text-black/60">404</p>
      <h1 className="type-title mt-3 text-black">Page not found</h1>
      <p className="mt-4 max-w-md text-[14px] leading-[1.6] text-black/65">
        The page you are looking for may have been moved or is no longer available.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/shop"
          className="inline-flex h-11 items-center justify-center bg-black px-7 text-[13px] font-normal uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-85"
        >
          Shop all
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center border border-black bg-white px-7 text-[13px] font-normal uppercase tracking-[0.04em] text-black transition-colors hover:bg-black hover:text-white"
        >
          Back to home
        </Link>
      </div>
    </main>
  )
}
