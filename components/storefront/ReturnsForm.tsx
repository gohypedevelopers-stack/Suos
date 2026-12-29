"use client"

import { useActionState } from "react"

import { submitReturnRequestAction, type ReturnRequestState } from "@/app/actions/returns"

const initialState: ReturnRequestState = {
  status: "idle",
  message: null,
}

export function ReturnsForm() {
  const [state, formAction, isPending] = useActionState(submitReturnRequestAction, initialState)

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <label className="sr-only" htmlFor="return-order-number">
        Order number
      </label>
      <input
        id="return-order-number"
        name="order-number"
        type="text"
        required
        autoComplete="off"
        placeholder="Order number"
        className="h-12 w-full border border-black px-4 text-[14px] leading-[1.4] tracking-[0.01em] outline-none placeholder:text-black/50 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
      />
      <label className="sr-only" htmlFor="return-email">
        Email address
      </label>
      <input
        id="return-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Email"
        className="h-12 w-full border border-black px-4 text-[14px] leading-[1.4] tracking-[0.01em] outline-none placeholder:text-black/50 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
      />
      <button
        type="submit"
        disabled={isPending}
        className="mt-4 flex h-12 w-full items-center justify-center bg-black text-[14px] font-normal uppercase leading-none tracking-[0.04em] text-white transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? "Checking…" : "Proceed"}
      </button>

      {state.message ? (
        <p
          role="status"
          aria-live="polite"
          className={`pt-2 text-[13px] leading-[1.5] ${
            state.status === "error" ? "text-red-700" : "text-black"
          }`}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  )
}
