import Link from "next/link"

import { BannerMedia } from "@/components/home/BannerMedia"

/**
 * Joins short words ("of", "the", "a"…) to the word after them with a
 * non-breaking space, so a line never ends on one: "NEVER OUT / OF CHARACTER"
 * rather than "NEVER OUT OF / CHARACTER". Works for any heading set in the admin.
 */
function keepShortWordsWithNext(text: string) {
  return text.replace(/\b(of|the|a|an|to|in|on|at|by|for|and|or|with)\s+/gi, "$1\u00A0")
}

/**
 * Shop page campaign banner (Figma: large heading bottom-left with an outlined
 * "Watch the campaign" button). Edited in Website content → Shop → Top banner.
 */
export function ShopHero({
  image,
  mobileImage,
  alt,
  heading,
  buttonText,
  href,
}: {
  image: string
  mobileImage?: string
  alt: string
  heading?: string
  buttonText?: string
  href?: string
}) {
  const link = href?.trim()

  return (
    <section className="relative h-[62svh] min-h-[380px] w-full overflow-hidden bg-[#1a1a1a] sm:h-[70vh]">
      {mobileImage ? (
        <>
          <div className="absolute inset-0 sm:hidden">
            <BannerMedia src={mobileImage} alt={alt} priority sizes="100vw" className="object-cover object-center" />
          </div>
          <div className="absolute inset-0 hidden sm:block">
            <BannerMedia src={image} alt={alt} priority sizes="100vw" className="object-cover object-center" />
          </div>
        </>
      ) : (
        <BannerMedia src={image} alt={alt} priority sizes="100vw" className="object-cover object-center" />
      )}

      {heading || (buttonText && link) ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-4 pb-8 pt-24 text-white sm:px-6 sm:pb-10 lg:px-8 lg:pb-12">
          {/* Phones (Figma): heading is a 276 × 84 block, two lines, 16px from the left. */}
          {heading ? (
            <h2 className="max-w-[276px] font-heading text-[32px] font-normal uppercase leading-[1.3] tracking-normal sm:max-w-[16ch] sm:text-[52px] sm:leading-[1.02] lg:text-[64px]">
              {keepShortWordsWithNext(heading)}
            </h2>
          ) : null}
          {buttonText && link ? (
            <Link
              href={link}
              // Phones (Figma): 32px tall, 10px text, 1% letter spacing.
              className="pointer-events-auto mt-2 inline-flex h-8 items-center border border-white px-2 text-[10px] font-normal uppercase leading-none tracking-[0.01em] transition-colors hover:bg-white hover:text-black sm:mt-6 sm:h-11 sm:px-4 sm:text-[16px] sm:tracking-normal"
            >
              {buttonText}
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
