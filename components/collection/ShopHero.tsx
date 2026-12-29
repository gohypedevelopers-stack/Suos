"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { BannerMedia } from "@/components/home/BannerMedia"
import { cn } from "@/lib/utils"

function keepShortWordsWithNext(text: string) {
  return text.replace(/\b(of|the|a|an|to|in|on|at|by|for|and|or|with)\s+/gi, "$1 ")
}

export type ShopHeroSlide = {
  image: string
  mobileImage?: string
  alt: string
  heading?: string
  buttonText?: string
  href?: string
}

export function ShopHero({ slides }: { slides: ShopHeroSlide[] }) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (slides.length <= 1) return
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length)
    }, 1000)
    return () => clearInterval(timer)
  }, [slides.length])

  return (
    <section className="relative -mt-[var(--header-stack-height)] h-[62svh] min-h-[380px] w-full overflow-hidden bg-[#1a1a1a] sm:h-[38vw] sm:max-h-[551px]">
      {slides.map((slide, index) => {
        const isActive = index === active
        const rawLink = slide.href?.trim()
        const normalizedLink = rawLink?.replace(/\/$/, "")
        const link = normalizedLink && normalizedLink !== "/collections" && normalizedLink !== "/shop" ? rawLink : undefined

        return (
          <div
            key={index}
            aria-hidden={!isActive}
            className={cn(
              "absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out",
              isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0",
            )}
          >
            {slide.mobileImage ? (
              <>
                <div className="absolute inset-0 sm:hidden">
                  <BannerMedia src={slide.mobileImage} alt={slide.alt} priority={index === 0} sizes="100vw" className="object-cover object-center" />
                </div>
                <div className="absolute inset-0 hidden sm:block">
                  <BannerMedia src={slide.image} alt={slide.alt} priority={index === 0} sizes="100vw" className="object-cover object-center" />
                </div>
              </>
            ) : (
              <BannerMedia src={slide.image} alt={slide.alt} priority={index === 0} sizes="100vw" className="object-cover object-center" />
            )}

            {(slide.heading || (slide.buttonText && link)) && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-4 pb-8 pt-24 text-white sm:hidden">
                {slide.heading ? (
                  <h2 className="max-w-[276px] font-heading text-[36px] font-normal uppercase leading-[1.3] tracking-normal">
                    {keepShortWordsWithNext(slide.heading)}
                  </h2>
                ) : null}
                {slide.buttonText && link ? (
                  <Link href={link} className="pointer-events-auto mt-2 inline-flex h-8 items-center border border-white px-2 text-[10px] font-normal uppercase leading-none tracking-[0.01em] transition-colors hover:bg-white hover:text-black">
                    {slide.buttonText}
                  </Link>
                ) : null}
              </div>
            )}
            {slide.buttonText && link && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden items-center justify-start px-6 pb-8 sm:flex lg:px-8 lg:pb-10">
                <Link href={link} className="pointer-events-auto inline-flex h-11 items-center border border-white px-4 text-[16px] font-normal uppercase leading-none tracking-normal text-white transition-colors hover:bg-white hover:text-black">
                  {slide.buttonText}
                </Link>
              </div>
            )}
          </div>
        )
      })}

      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 sm:bottom-5 z-30 flex items-center justify-center">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className="group/ind flex cursor-pointer items-center justify-center px-1 py-2"
            >
              <span
                className={cn(
                  "block h-[3px] w-8 transition-colors duration-200 lg:w-10",
                  idx === active ? "bg-white" : "bg-white/70 group-hover/ind:bg-white",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
