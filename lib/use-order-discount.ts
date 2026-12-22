"use client"

import { useEffect, useRef, useState } from "react"

import { validatePromoCodeAction, type ValidatePromoCodeActionResult } from "@/app/actions/checkout"
import { getAutoApplyDiscountCodeAction, getAutomaticOffersAction } from "@/app/actions/discounts"
import {
  bestAutomaticOffer,
  describeValue,
  discountAmount,
  formatRupees,
  pickDiscount,
  SHIPPING_IS_ALWAYS_FREE,
  type AutomaticOffer,
} from "@/lib/checkout-rules"

export type AppliedCode = Extract<ValidatePromoCodeActionResult, { success: true }>

/** A code applied in the bag is carried to checkout (and survives a reload). */
const SAVED_CODE_KEY = "suos-promo-code"
const OFFERS_TTL_MS = 5 * 60 * 1000

let offersCache: { at: number; promise: Promise<AutomaticOffer[]> } | null = null

function loadAutomaticOffers() {
  if (!offersCache || Date.now() - offersCache.at > OFFERS_TTL_MS) {
    const promise = getAutomaticOffersAction().catch(() => {
      offersCache = null
      return [] as AutomaticOffer[]
    })
    offersCache = { at: Date.now(), promise }
  }
  return offersCache.promise
}

function readSavedCode() {
  try {
    return localStorage.getItem(SAVED_CODE_KEY)
  } catch {
    return null
  }
}

function writeSavedCode(code: string | null) {
  try {
    if (code) localStorage.setItem(SAVED_CODE_KEY, code)
    else localStorage.removeItem(SAVED_CODE_KEY)
  } catch {
    // Private mode: the code just won't carry over.
  }
}

/** Call once an order is placed so the next bag starts clean. */
export function forgetSavedPromoCode() {
  writeSavedCode(null)
}

export function describeCode(code: AppliedCode) {
  const base = code.freeShipping ? "Free shipping" : `${describeValue(code.valueType, code.value)} your order`
  if (code.minimumAmount !== null) return `${base} (orders ${formatRupees(code.minimumAmount)}+)`
  if (code.minimumQuantity !== null) return `${base} (${code.minimumQuantity}+ items)`
  return base
}

function shortfall(code: AppliedCode, subtotal: number, quantity: number) {
  if (code.minimumAmount !== null && subtotal < code.minimumAmount) {
    return `Add ${formatRupees(code.minimumAmount - subtotal)} more to use this code.`
  }
  if (code.minimumQuantity !== null && quantity < code.minimumQuantity) {
    const missing = code.minimumQuantity - quantity
    return `Add ${missing} more item${missing === 1 ? "" : "s"} to use this code.`
  }
  return null
}

/**
 * The discount for the current bag, worked out the same way checkout's
 * server does: automatic offers from Admin > Discounts, or the customer's
 * code when it saves more. They never stack. Shared by the bag and checkout
 * so both always show the same total.
 */
export function useOrderDiscount(subtotal: number, quantity: number) {
  const [offers, setOffers] = useState<AutomaticOffer[]>([])
  const [userCode, setUserCode] = useState<AppliedCode | null>(null)
  const [linkedCode, setLinkedCode] = useState<AppliedCode | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const restored = useRef(false)
  const linkedDismissed = useRef(false)

  useEffect(() => {
    let live = true
    loadAutomaticOffers().then((list) => {
      if (live) setOffers(list)
    })
    return () => {
      live = false
    }
  }, [])

  // Bring back a code applied in the bag or before a reload, once the bag has loaded.
  useEffect(() => {
    if (restored.current || subtotal <= 0) return
    restored.current = true
    const saved = readSavedCode()
    if (!saved) return
    validatePromoCodeAction(saved, subtotal, quantity)
      .then((res) => {
        if (res.success) setUserCode(res)
        else writeSavedCode(null)
      })
      .catch(() => {})
  }, [subtotal, quantity])

  // A code linked to a milestone under Discounts > Cart offer bar applies itself.
  useEffect(() => {
    if (subtotal <= 0 || userCode || linkedDismissed.current || readSavedCode()) return
    let cancelled = false
    getAutoApplyDiscountCodeAction(subtotal)
      .then(async (code) => {
        if (!code) return null
        const res = await validatePromoCodeAction(code, subtotal, quantity)
        return res.success ? res : null
      })
      .then((res) => {
        if (!cancelled) setLinkedCode(res)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [subtotal, quantity, userCode])

  const code = userCode ?? linkedCode
  const best = bestAutomaticOffer(offers, subtotal, quantity)
  const automaticAmount = best?.amount ?? 0
  const codeShortfall = code ? shortfall(code, subtotal, quantity) : null
  const codeEligible = Boolean(code) && !codeShortfall
  const codeAmount =
    code && codeEligible && !code.freeShipping ? discountAmount(code.valueType, code.value, subtotal) : 0
  const used = pickDiscount(automaticAmount, codeAmount)
  const discount = used === "code" ? codeAmount : used === "automatic" ? automaticAmount : 0
  const freeShipping = Boolean(code?.freeShipping) && codeEligible

  let codeNote: string | null = null
  if (code && codeShortfall) codeNote = codeShortfall
  else if (code && !code.freeShipping && used === "automatic" && best) {
    codeNote =
      codeAmount === best.amount
        ? `Not used: ${best.offer.title} already gives you the same saving.`
        : `Not used: ${best.offer.title} saves you more on this order.`
  }

  /** `info`: the code is fine but adds nothing (the customer already has the better deal). */
  const applyCode = async (raw: string): Promise<{ ok: boolean; info?: boolean; message: string }> => {
    const entered = raw.trim().toUpperCase()
    if (!entered) return { ok: false, message: "Enter a promo code." }
    setIsApplying(true)
    try {
      const res = await validatePromoCodeAction(entered, subtotal, quantity)
      if (!res.success) return { ok: false, message: res.message }
      if (res.freeShipping && SHIPPING_IS_ALWAYS_FREE) {
        return { ok: false, info: true, message: `Shipping is already free on every order, so ${res.code} isn't needed.` }
      }
      const amount = res.freeShipping ? 0 : discountAmount(res.valueType, res.value, subtotal)
      if (!res.freeShipping && best && amount <= best.amount) {
        return {
          ok: false,
          info: true,
          message: `${res.code} can't be combined with ${best.offer.title}, which already ${
            amount === best.amount ? "gives you the same saving" : "saves you more"
          } (${formatRupees(best.amount)} off).`,
        }
      }
      setUserCode(res)
      writeSavedCode(res.code)
      return {
        ok: true,
        message: best
          ? `${res.code} applied in place of ${best.offer.title}, because it saves you more.`
          : `${res.code} applied.`,
      }
    } catch {
      return { ok: false, message: "We couldn't check that code. Please try again." }
    } finally {
      setIsApplying(false)
    }
  }

  const removeCode = () => {
    if (userCode) {
      setUserCode(null)
      writeSavedCode(null)
    } else if (linkedCode) {
      linkedDismissed.current = true
      setLinkedCode(null)
    }
  }

  return {
    /** The automatic offer this order gets, if it's the one being used. */
    automatic: used === "automatic" ? best : null,
    code,
    codeNote,
    codeAmount,
    used,
    discount,
    freeShipping,
    isApplying,
    applyCode,
    removeCode,
    /** Sent with the order; the server re-checks it and keeps the better discount. */
    orderCode: code?.code,
  }
}

export type OrderDiscount = ReturnType<typeof useOrderDiscount>
