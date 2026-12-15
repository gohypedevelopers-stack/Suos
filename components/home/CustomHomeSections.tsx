import { FullWidthBanner } from "@/components/home/FullWidthBanner"
import { isSectionLive, type HomeCustomSection, type HomeSectionTile, type HomeSlot } from "@/lib/home-sections"
import type { HomeBannerSectionItem } from "@/lib/server/dal/banners"
import { cn } from "@/lib/utils"

function toBanner(sectionId: string, index: number, tile: HomeSectionTile): HomeBannerSectionItem {
  const hasText = Boolean(tile.title || tile.subtitle || tile.ctaText)
  return {
    id: `${sectionId}-${index}`,
    title: tile.title || null,
    subtitle: tile.subtitle || null,
    desktopImageUrl: tile.media,
    mobileImageUrl: tile.mobileMedia || null,
    ctaText: tile.ctaText || null,
    ctaLink: tile.link || null,
    // A light shade only when there's text to read over the photo.
    overlayOpacity: hasText ? 20 : 0,
  }
}

/** Custom sections (added in Banners) that sit after the built-in `after` section. */
export function CustomHomeSections({ sections, after }: { sections: HomeCustomSection[]; after: HomeSlot }) {
  const live = sections.filter((section) => section.after === after && isSectionLive(section))
  if (live.length === 0) return null

  return (
    <>
      {live.map((section) =>
        section.layout === "split" ? (
          <div key={section.id} className="grid w-full grid-cols-1 bg-white md:grid-cols-2">
            {section.tiles.map((tile, index) => (
              <FullWidthBanner
                key={index}
                banner={toBanner(section.id, index, tile)}
                fallbackSrc={tile.media}
                defaultAlt="SUOS"
                textPosition="bottom-left"
                className="aspect-[4/5]"
              />
            ))}
          </div>
        ) : (
          <FullWidthBanner
            key={section.id}
            banner={toBanner(section.id, 0, section.tiles[0])}
            fallbackSrc={section.tiles[0].media}
            defaultAlt="SUOS"
            textPosition="bottom-left"
            className={cn("sm:aspect-[16/7]", section.tiles[0].mobileMedia ? "aspect-[4/5]" : "aspect-[16/9]")}
          />
        ),
      )}
    </>
  )
}
