"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { ChevronRight, LoaderCircle, Plus, SlidersHorizontal, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { saveCartOfferBarAction } from "@/app/actions/discounts"
import type { AdminDiscountCodeOption } from "@/lib/server/dal/discounts"

export type CartOfferBarMilestone = {
  amount: number
  label: string
  reward: string
  discountCode?: string | null
}

function inputClass(extra = "") {
  return `h-10 w-full rounded-lg border border-black/20 bg-white px-3 text-sm outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 ${extra}`
}

function ProgressPreview({ milestones }: { milestones: CartOfferBarMilestone[] }) {
  const valid = milestones.filter((m) => m.amount > 0)
  if (valid.length === 0) {
    return (
      <div className="rounded-lg bg-black px-4 py-6 text-center">
        <p className="text-[12px] uppercase tracking-[0.04em] text-white/50">No milestones configured</p>
      </div>
    )
  }

  const positions = valid.length === 1 ? [50] : valid.map((_, i) => 15 + (i / (valid.length - 1)) * 75)
  const maxPos = positions[positions.length - 1]

  return (
    <div className="overflow-hidden rounded-lg bg-black px-5 py-5 text-center">
      <p className="text-[11px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-white sm:text-[12px]">
        SHOP FOR ₹{valid[0].amount.toLocaleString("en-IN")} TO GET {valid[0].reward}
      </p>
      <div className="relative mx-auto mt-5 h-[3.5rem] max-w-[360px]">
        <div className="absolute left-0 top-[0.875rem] h-px bg-white/30" style={{ width: `${maxPos}%` }} />
        {valid.map((m, i) => (
          <div key={i} className="absolute top-[0.875rem] -translate-x-1/2 -translate-y-1/2" style={{ left: `${positions[i]}%` }}>
            <span className="block size-3.5 rounded-full border-[1.5px] border-white bg-black" />
            <span className="absolute left-1/2 top-[1.3rem] -translate-x-1/2 whitespace-nowrap text-[10px] font-normal uppercase leading-[1.4] tracking-[0.04em] text-white/60">
              {m.label || `SHOP ₹${m.amount.toLocaleString("en-IN")}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function CartOfferBarEditor({
  initial,
  discountCodes,
  automaticMilestones,
}: {
  initial: CartOfferBarMilestone[]
  discountCodes: AdminDiscountCodeOption[]
  /** What the bar shows when no milestones are saved here. */
  automaticMilestones: CartOfferBarMilestone[]
}) {
  const [milestones, setMilestones] = useState<CartOfferBarMilestone[]>(initial)
  const [isPending, startTransition] = useTransition()
  const usingAutomatic = milestones.length === 0

  const update = (index: number, patch: Partial<CartOfferBarMilestone>) => {
    setMilestones((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)))
  }

  const addMilestone = () => {
    if (milestones.length >= 5) return
    setMilestones((prev) => [...prev, { amount: 0, label: "", reward: "" }])
  }

  const removeMilestone = (index: number) => {
    setMilestones((prev) => prev.filter((_, i) => i !== index))
  }

  const save = () => {
    const sorted = milestones
      .filter((m) => m.amount > 0)
      .map((m) => ({
        ...m,
        label: m.label.trim() || `SHOP ₹${Math.round(m.amount).toLocaleString("en-IN")}`,
        reward: m.reward.trim() || "DISCOUNT",
      }))
      .sort((a, b) => a.amount - b.amount)

    startTransition(async () => {
      const result = await saveCartOfferBarAction(sorted)
      if (!result.success) {
        toast.error(result.message)
        return
      }
      setMilestones(sorted)
      toast.success(sorted.length ? "Cart offer bar updated." : "The cart bar now shows your automatic discounts.")
    })
  }

  return (
    <main className="min-h-full flex-1 bg-[#f5f5f5] p-4 text-black sm:p-5">
      <div className="w-full">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/dashboard/discounts" className="text-xs font-medium text-black/55 transition hover:text-black hover:underline">
              Discounts
            </Link>
            <h1 className="mt-1 flex items-center gap-1.5 text-lg font-semibold">
              <SlidersHorizontal className="size-4" />
              <ChevronRight className="size-4 text-black/45" />
              Cart offer bar
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/discounts" className="inline-flex h-9 items-center rounded-lg bg-black/[0.06] px-3 text-sm font-medium transition hover:bg-black/10">
              Discard
            </Link>
            <button type="button" onClick={save} disabled={isPending} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-black px-3 text-sm font-medium text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:bg-black/30">
              {isPending ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
              Save changes
            </button>
          </div>
        </header>

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-4">
            <section className="rounded-xl border border-black/10 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold">Milestones</h2>
              <p className="mt-1 text-xs text-black/55">
                Each milestone appears as a dot on the cart progress bar. Customers see the next milestone they need to reach.
              </p>

              {usingAutomatic ? (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-950">
                  <p className="font-semibold">Showing your automatic discounts</p>
                  {automaticMilestones.length ? (
                    <>
                      <p className="mt-1">
                        No custom milestones are saved, so the bar shows the automatic discounts from{" "}
                        <Link href="/dashboard/discounts" className="font-semibold underline">Discounts</Link>.
                        It always matches what checkout gives:
                      </p>
                      <ul className="mt-1.5 space-y-0.5">
                        {automaticMilestones.map((m) => (
                          <li key={m.amount}>• {m.label} → {m.reward}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="mt-1">
                      You have no active automatic discount with a minimum order amount, so the cart bar is hidden. Create one under{" "}
                      <Link href="/dashboard/discounts" className="font-semibold underline">Discounts</Link>{" "}
                      (method: Automatic) and it appears here by itself.
                    </p>
                  )}
                  <p className="mt-1.5 text-emerald-900/75">Only add milestones below if you want different text on the bar.</p>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
                  <p className="min-w-0 flex-1">
                    These milestones replace your automatic discounts on the bar. Keep the amounts and rewards in line with your real discounts, or customers may expect an offer checkout doesn&apos;t give.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMilestones([])}
                    className="h-8 shrink-0 rounded-md border border-amber-300 bg-white px-2.5 font-medium transition hover:bg-amber-100"
                  >
                    Use automatic discounts instead
                  </button>
                </div>
              )}

              <div className="mt-4 space-y-4">
                {milestones.map((m, i) => (
                  <div key={i} className="rounded-lg border border-black/10 bg-black/[0.015] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-black/60">Milestone {i + 1}</span>
                      <button type="button" onClick={() => removeMilestone(i)} aria-label={`Remove milestone ${i + 1}`} className="grid size-7 place-items-center rounded-md text-black/45 transition hover:bg-black/[0.06] hover:text-red-600">
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <label className="grid gap-1.5 text-xs font-medium">
                        Minimum amount (₹)
                        <input
                          value={m.amount || ""}
                          onChange={(e) => update(i, { amount: Number(e.target.value) || 0 })}
                          inputMode="numeric"
                          placeholder="4500"
                          className={inputClass()}
                        />
                      </label>
                      <label className="grid gap-1.5 text-xs font-medium">
                        Label
                        <input
                          value={m.label}
                          onChange={(e) => update(i, { label: e.target.value })}
                          placeholder={`SHOP ₹${(m.amount || 0).toLocaleString("en-IN")}`}
                          className={inputClass()}
                        />
                      </label>
                      <label className="grid gap-1.5 text-xs font-medium">
                        Reward text
                        <input
                          value={m.reward}
                          onChange={(e) => update(i, { reward: e.target.value })}
                          placeholder="10% OFF"
                          className={inputClass()}
                        />
                      </label>
                    </div>
                    <div className="mt-3">
                      <label className="grid gap-1.5 text-xs font-medium">
                        Discount code (auto-applied at checkout)
                        <select
                          value={m.discountCode || ""}
                          onChange={(e) => update(i, { discountCode: e.target.value || null })}
                          className={inputClass()}
                        >
                          <option value="">No discount code</option>
                          {discountCodes.map((d) => (
                            <option key={d.code} value={d.code}>
                              {d.code} — {d.title}{!d.isActive ? " (inactive)" : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className="mt-1 text-[11px] text-black/45">
                        When the customer's cart reaches this amount, the selected discount code will be automatically applied at checkout.
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {milestones.length < 5 ? (
                <button type="button" onClick={addMilestone} className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-black/20 px-3 text-xs font-medium text-black/60 transition hover:border-black/40 hover:text-black">
                  <Plus className="size-3.5" />
                  Add milestone
                </button>
              ) : null}
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-xl border border-black/10 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold">Live preview</h2>
              <p className="mt-1 text-xs text-black/55">How the progress bar looks in the cart sidebar.</p>
              <div className="mt-3">
                <ProgressPreview milestones={usingAutomatic ? automaticMilestones : milestones} />
              </div>
            </section>

            <section className="rounded-xl border border-black/10 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold">How it works</h2>
              <ul className="mt-2 space-y-2 text-xs leading-5 text-black/60">
                <li>• Each milestone shows as a dot on the progress bar</li>
                <li>• Customers see how much more they need to spend</li>
                <li>• The <strong>label</strong> appears below the dot (e.g. "SHOP ₹2,999")</li>
                <li>• The <strong>reward text</strong> appears in the headline (e.g. "TO GET 10% OFF")</li>
                <li>• Link a <strong>discount code</strong> to auto-apply it at checkout when the milestone is reached</li>
                <li>• Leave label blank to auto-generate from the amount</li>
                <li>• With no milestones saved, the bar shows your <strong>automatic discounts</strong> instead</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}
