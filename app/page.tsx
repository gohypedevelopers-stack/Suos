import type { Metadata } from "next"

import { Hero } from "@/components/home/Hero"
import { DenimCarousel } from "@/components/home/DenimCarousel"
import { DenimEditorialSection } from "@/components/home/DenimEditorialSection"
import { BannerSlider } from "@/components/home/BannerSlider"
import { RecommendedSection } from "@/components/home/RecommendedSection"
import { ResponsibleDenimSection } from "@/components/home/ResponsibleDenimSection"
import { ProductBannerSection } from "@/components/home/ProductBannerSection"
import { LookbookCarousel } from "@/components/home/LookbookCarousel"
import { LaunchOfferBar } from "@/components/home/LaunchOfferBar"
import { TrendingSection } from "@/components/home/TrendingSection"
import { SplitBannerSection } from "@/components/home/SplitBannerSection"
import { listPublishedProducts } from "@/lib/server/dal/products"
import { getHomeBanners } from "@/lib/server/dal/banners"
import { getHomeCustomSections } from "@/lib/server/dal/home-sections"
import { CustomHomeSections } from "@/components/home/CustomHomeSections"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Stylish & Trendy Jeans for Men, Made in India | SUOS",
  description:
    "SUOS makes stylish jeans for men in India. Shop straight, bootcut, cargo and regular fits in 28 fresh washes, sizes 28 to 36, with easy exchanges.",
  alternates: { canonical: "/" },
}

export default async function Home() {
  const [products, banners, customSections] = await Promise.all([
    listPublishedProducts(),
    getHomeBanners(),
    getHomeCustomSections(),
  ])
  // Custom image/video sections added in Banners, placed after a built-in section.
  const after = (slot: Parameters<typeof CustomHomeSections>[0]["after"]) => (
    <CustomHomeSections sections={customSections} after={slot} />
  )
  
  // "You May Also Like" shows the next 6 products after the 8 in Our Favourite.
  const alsoLike = products.length >= 14 ? products.slice(8, 14) : products.slice(0, 6)

  // Order follows the Revised_Home Page Figma frame. The launch offer bar and
  // feature banner aren't in that frame; both stay hidden unless switched on in admin.
  return (
    <main className="flex-1 bg-white">
      <h1 className="bg-black text-center text-[11px] uppercase tracking-[0.08em] text-white/70 pt-2 pb-1">Stylish Jeans for Men, Made in India</h1>
      <Hero banners={banners.hero} />
      {after("hero")}
      <SplitBannerSection banners={banners.split} />
      {after("split")}
      <LaunchOfferBar />
      <TrendingSection products={products.slice(0, 8)} />
      {after("trending")}
      <BannerSlider banners={banners.feature ? [banners.feature] : []} />
      {after("feature")}
      {after("middle")}
      <DenimCarousel slides={banners.denimCarousel} />
      {after("denimCarousel")}
      <DenimEditorialSection banners={banners.editorial} />
      {after("editorial")}
      <LookbookCarousel />
      {after("lookbook")}
      <ProductBannerSection banner={banners.bottom} />
      {after("bottom")}
      <RecommendedSection products={alsoLike} />
      {after("recommended")}
      <ResponsibleDenimSection />
      {after("responsible")}
    </main>
  )
}
