import Image, { type StaticImageData } from "next/image"

import type { FitType } from "@/components/size-guide/sizeChartData"
import { cn } from "@/lib/utils"
import bootcutDiagram from "@/public/Size Guide - SUOS/Bootcut.png"
import straightDiagram from "@/public/Size Guide - SUOS/Straight Fit.png"
import regularDiagram from "@/public/Size Guide - SUOS/Regular Fit.png"

const FIT_IMAGES: Record<FitType, StaticImageData> = {
  bootcut: bootcutDiagram,
  straight: straightDiagram,
  regular: regularDiagram,
}

export function JeansDiagram({
  fit = "bootcut",
  compact = false,
  className,
}: {
  fit?: FitType
  compact?: boolean
  className?: string
}) {
  return (
    <div className={cn("relative", className)}>
      <Image
        src={FIT_IMAGES[fit]}
        alt={`${fit} fit measurement guide — waist, hip, inseam, full length and bottom opening`}
        unoptimized
        sizes={compact ? "(min-width: 640px) 400px, 90vw" : "(min-width: 768px) 340px, 300px"}
        className="h-auto w-full"
      />
    </div>
  )
}
