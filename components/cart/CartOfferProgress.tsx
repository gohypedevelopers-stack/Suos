"use client"

import { useEffect, useState } from "react"

import { getCartOfferMilestonesAction } from "@/app/actions/discounts"
import { useCart } from "@/lib/cart-context"
import { cn } from "@/lib/utils"
import type { CartOfferMilestone } from "@/lib/server/dal/discounts"

const fallbackMilestones: CartOfferMilestone[] = [
  { amount: 4500, label: "SHOP ₹4,500", reward: "10% OFF" },
  { amount: 12000, label: "SHOP ₹12,000", reward: "15% OFF" },
  { amount: 15000, label: "SHOP ₹15,000", reward: "VIP PRIVILEGE" },
]

function computePositions(milestones: CartOfferMilestone[]) {
  const count = milestones.length
  if (count === 0) return []
  if (count === 1) return [50]
  return milestones.map((_, i) => 15 + (i / (count - 1)) * 75)
}

export function CartOfferProgress() {
  const { cart } = useCart()
  const [milestones, setMilestones] = useState<CartOfferMilestone[]>(fallbackMilestones)

  useEffect(() => {
    getCartOfferMilestonesAction().then((result) => {
      if (result.length > 0) setMilestones(result)
    })
  }, [])

  const positions = computePositions(milestones)
  const maxPos = positions.length > 0 ? positions[positions.length - 1] : 90

  const subtotal = cart.reduce((acc, item) => {
    const raw = (item.price || "0").replace(/[^\d.]/g, "")
    const num = parseFloat(raw) || 0
    return acc + num * (item.quantity || 1)
  }, 0)

  let fillPercent = 0
  let headlineText = ""

  if (milestones.length === 0) {
    headlineText = "ADD ITEMS TO YOUR CART"
  } else {
    const nextMilestone = milestones.find((m) => subtotal < m.amount)

    if (!nextMilestone) {
      fillPercent = maxPos
      headlineText = "YOU'VE UNLOCKED ALL PRIVILEGES!"
    } else {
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
  }

  return (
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
  )
}
