import type { Metadata } from "next"

import { AppSidebar } from "@/components/admin-dashboard/app-sidebar"
import { ContentManager } from "@/components/admin-dashboard/content-manager"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getSiteContentForAdmin } from "@/lib/server/dal/site-content"
import { listPublishedProducts } from "@/lib/server/dal/products"

export const metadata: Metadata = {
  title: "Website Content | SUOS Admin",
  description: "Edit announcements, the launch offer, carousels, contact details, FAQs and policies.",
}

export const dynamic = "force-dynamic"

export default async function ContentPage() {
  const view = await getSiteContentForAdmin()
  const products = (await listPublishedProducts()).map((product) => ({
    id: product.id, title: product.title, image: product.image, gallery: product.gallery ?? [],
  }))

  return (
    <TooltipProvider>
      <SidebarProvider className="min-h-svh">
        <AppSidebar />
        <SidebarInset>
          <ContentManager initial={view} products={products} />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
