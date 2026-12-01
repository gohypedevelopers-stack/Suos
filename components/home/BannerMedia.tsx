import Image from "next/image"
import type { CSSProperties } from "react"

import { isVideoMedia } from "@/lib/banner-media"
import { cn } from "@/lib/utils"

/**
 * Drop-in for a filling `next/image` in banners: an image as before, or a
 * muted, looping, inline video when the uploaded file is an MP4 / WebM. Every
 * banner slot can therefore take either.
 */
export function BannerMedia({
  src,
  alt,
  sizes = "100vw",
  className,
  style,
  priority,
  draggable,
}: {
  src: string
  alt: string
  /** Accepted for parity with next/image; the media always fills its box. */
  fill?: boolean
  sizes?: string
  className?: string
  style?: CSSProperties
  priority?: boolean
  draggable?: boolean
}) {
  if (isVideoMedia(src)) {
    return (
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload={priority ? "auto" : "metadata"}
        aria-label={alt}
        draggable={draggable}
        className={cn("absolute inset-0 h-full w-full object-cover", className)}
        style={style}
      />
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      draggable={draggable}
      className={className}
      style={style}
    />
  )
}
