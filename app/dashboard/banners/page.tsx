import type { Metadata } from "next"

import { AppSidebar } from "@/components/admin-dashboard/app-sidebar"
import { BannerManager } from "@/components/admin-dashboard/banner-manager"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { listBannersForAdmin } from "@/lib/server/dal/banners"
import { getHomeCustomSectionsForAdmin } from "@/lib/server/dal/home-sections"

export const metadata: Metadata = {
  title: "Banners | SUOS Admin",
  description: "Manage homepage banners in the SUOS admin dashboard.",
}

export default async function BannersPage() {
  const [banners, customSections] = await Promise.all([listBannersForAdmin(), getHomeCustomSectionsForAdmin()])

  return (
    <TooltipProvider>
      <SidebarProvider className="min-h-svh">
        <AppSidebar />
        <SidebarInset>
          <BannerManager initialBanners={banners} customSections={customSections} />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
