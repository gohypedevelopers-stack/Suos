import Image from "next/image"
import Link from "next/link"

/** Full-width editorial banner image, optionally linking somewhere. Fades in slowly as it scrolls into view. */
export function CollectionBanner({
  image,
  alt,
  href,
}: {
  image: string
  alt: string
  href?: string
}) {
  if (!image) return null

  const content = (
    <Image
      src={image}
      alt={alt}
      width={1600}
      height={1000}
      sizes="100vw"
      className="block h-auto w-full"
    />
  )

  const className =
    "relative block w-full overflow-hidden bg-[#e7e7e4]"

  return href ? (
    <Link href={href} data-reveal="fade" className={className} aria-label={alt}>
      {content}
    </Link>
  ) : (
    <div data-reveal="fade" className={className}>{content}</div>
  )
}
