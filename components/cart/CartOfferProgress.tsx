"use client"

import { useEffect, useState } from "react"

import { getCartOfferMilestonesAction } from "@/app/actions/discounts"
import { useCart } from "@/lib/cart-context"
import { cn } from "@/lib/utils"
import type { CartOfferMilestone } from "@/lib/server/dal/discounts"

function computePositions(milestones: CartOfferMilestone[]) {
  const count = milestones.length
  if (count === 0) return []
  if (count === 1) return [50]
  return milestones.map((_, i) => 15 + (i / (count - 1)) * 75)
}

/**
 * The side-cart progress bar. Its milestones come from Admin > Discounts
 * (automatic offers with a minimum order amount, or the saved Cart offer
 * bar), never from built-in numbers, so it can't promise an offer checkout
 * doesn't give. With no milestones it isn't shown at all.
 */
export function CartOfferProgress({ className }: { className?: string }) {
  const { cart } = useCart()
  const [milestones, setMilestones] = useState<CartOfferMilestone[] | null>(null)

  useEffect(() => {
    let live = true
    getCartOfferMilestonesAction()
      .then((result) => {
        if (live) setMilestones(result)
      })
      .catch(() => {
        if (live) setMilestones([])
      })
    return () => {
      live = false
    }
  }, [])

  if (!milestones || milestones.length === 0) return null

  const positions = computePositions(milestones)
  const maxPos = positions.length > 0 ? positions[positions.length - 1] : 90

  const subtotal = cart.reduce((acc, item) => {
    const raw = (item.price || "0").replace(/[^\d.]/g, "")
    const num = parseFloat(raw) || 0
    return acc + num * (item.quantity || 1)
  }, 0)

  const nextMilestone = milestones.find((m) => subtotal < m.amount)
  let fillPercent = maxPos
  let headlineText = "YOU'VE UNLOCKED ALL PRIVILEGES!"

  if (nextMilestone) {
    const idx = milestones.indexOf(nextMilestone)
    const prevAmount = idx > 0 ? milestones[idx - 1].amount : 0
    const prevPos = idx > 0 ? positions[idx - 1] : 0
    const range = nextMilestone.amount - prevAmount
    const posRange = positions[idx] - prevPos
    const progress = Math.max(0, subtotal - prevAmount)
    fillPercent = prevPos + (progress / range) * posRange

    const remaining = nextMilestone.amount - subtotal
    headlineText = `SHOP FOR ₹${remaining.toLocaleString("en-IN")} TO GET ${nextMilestone.reward}`
  }

  return (
    <div className={className}>
      <section className="mx-auto w-full max-w-[420px] text-center">
        <h2 className="text-[13px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-white sm:text-[14px]">
          {headlineText}
        </h2>

        <div className="relative mt-6 h-[4rem]">
          <div
            className="absolute left-0 top-[0.875rem] h-px bg-white/30"
            style={{ width: `${maxPos}%` }}
          />
          <div
            className="absolute left-0 top-[0.875rem] h-px bg-white transition-all duration-300 ease-out"
            style={{ width: `${Math.min(maxPos, fillPercent)}%` }}
          />

          {milestones.map((item, i) => {
            const isReached = subtotal >= item.amount
            return (
              <div
                key={item.amount}
                className="absolute top-[0.875rem] -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${positions[i]}%` }}
              >
                <span
                  className={cn(
                    "block size-4 rounded-full border-[1.5px] border-white transition-colors duration-300",
                    isReached ? "bg-white" : "bg-black"
                  )}
                />
                <span
                  className={cn(
                    "absolute left-1/2 top-[1.45rem] -translate-x-1/2 whitespace-nowrap text-[11px] font-normal uppercase leading-[1.4] tracking-[0.04em] transition-colors sm:text-[12px]",
                    isReached ? "text-white" : "text-white/60"
                  )}
                >
                  {item.label}
                </span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
