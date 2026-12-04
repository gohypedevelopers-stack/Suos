import type { Metadata } from "next"

import { AppSidebar } from "@/components/admin-dashboard/app-sidebar"
import { CartOfferBarEditor } from "@/components/admin-dashboard/cart-offer-bar-editor"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getCartOfferBarConfig } from "@/lib/server/dal/cart-offer-bar"
import { listDiscountCodeOptionsForAdmin } from "@/lib/server/dal/discounts"

export const metadata: Metadata = {
  title: "Cart offer bar | SUOS Admin",
  description: "Edit the cart progress bar milestones and text.",
}

export default async function CartOfferBarPage() {
  const [milestones, discountCodes] = await Promise.all([
    getCartOfferBarConfig(),
    listDiscountCodeOptionsForAdmin(),
  ])
  return (
    <TooltipProvider>
      <SidebarProvider className="min-h-svh">
        <AppSidebar />
        <SidebarInset>
          <CartOfferBarEditor initial={milestones} discountCodes={discountCodes} />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
