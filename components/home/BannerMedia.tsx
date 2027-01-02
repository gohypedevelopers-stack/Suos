import { mediaUrl } from "@/lib/media-url"
import Image from "next/image"
import type { CSSProperties } from "react"

import { SoundVideo } from "@/components/SoundVideo"
import { isVideoMedia } from "@/lib/banner-media"
import { cn } from "@/lib/utils"

/**
 * Drop-in for a filling `next/image` in banners: an image as before, or a
 * muted, looping, inline video (with an unmute button) when the uploaded file is an MP4 / WebM. Every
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
      <SoundVideo
        src={mediaUrl(src)}
        preload={priority ? "auto" : "metadata"}
        ariaLabel={alt}
        draggable={draggable}
        className={cn("absolute inset-0 h-full w-full object-cover", className)}
        style={style}
      />
    )
  }

  return (
    <Image
      src={mediaUrl(src)}
      alt={alt}
      fill
      sizes={sizes}
      quality={80}
      priority={priority}
      draggable={draggable}
      className={className}
      style={style}
    />
  )
}
