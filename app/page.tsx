import type { Metadata } from "next"

import { Hero } from "@/components/home/Hero"
import { DenimCarousel } from "@/components/home/DenimCarousel"
import { DenimEditorialSection } from "@/components/home/DenimEditorialSection"
import { MotionBannerSection } from "@/components/home/MotionBannerSection"
import { RecommendedSection } from "@/components/home/RecommendedSection"
import { ResponsibleDenimSection } from "@/components/home/ResponsibleDenimSection"
import { ProductBannerSection } from "@/components/home/ProductBannerSection"
import { LookbookCarousel } from "@/components/home/LookbookCarousel"
import { LaunchOfferBar } from "@/components/home/LaunchOfferBar"
import { FeatureBannerSection } from "@/components/home/FeatureBannerSection"
import { TrendingSection } from "@/components/home/TrendingSection"
import { SplitBannerSection } from "@/components/home/SplitBannerSection"
import { listPublishedProducts } from "@/lib/server/dal/products"
import { getHomeBanners } from "@/lib/server/dal/banners"
import { getHomeCustomSections } from "@/lib/server/dal/home-sections"
import { CustomHomeSections } from "@/components/home/CustomHomeSections"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "SUOS | Luxury Menswear & Premium Denim",
  description:
    "Discover SUOS — contemporary luxury menswear, artisanal denim, and tailored essentials crafted in India. Explore our curated collections of premium denim, shirts, and modern luxury essentials.",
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
    <main className="flex-1 bg-black">
      <Hero banners={banners.hero} />
      {after("hero")}
      <SplitBannerSection banners={banners.split} />
      {after("split")}
      <LaunchOfferBar />
      <TrendingSection products={products.slice(0, 8)} />
      {after("trending")}
      {/* Client: the full-width chair image sits below Our Favourite. */}
      <FeatureBannerSection banner={banners.feature} />
      {after("feature")}
      <MotionBannerSection banner={banners.middle} />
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
