"use server"

import { after } from "next/server"
import { z } from "zod"

import { getCurrentUser } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"
import { notifyContactMessage } from "@/lib/server/notifications"
import { formatOrderNumber } from "@/lib/utils"

export type ReturnRequestState = {
  status: "idle" | "success" | "error"
  message: string | null
}

const returnRequestSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(1, "Enter your order number.")
    .transform((value) => {
      const digits = value.replace(/^#/, "").replace(/^suos-/i, "").trim()
      return Number.parseInt(digits, 10)
    })
    .refine((value) => Number.isFinite(value) && value > 0, "Enter a valid order number."),
  email: z.string().trim().email("Enter the email address used for your order."),
})

export async function submitReturnRequestAction(
  _prevState: ReturnRequestState,
  formData: FormData,
): Promise<ReturnRequestState> {
  const parsed = returnRequestSchema.safeParse({
    orderNumber: formData.get("order-number") ?? "",
    email: formData.get("email") ?? "",
  })

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Check your order number and email address."
    return { status: "error", message: firstIssue }
  }

  const { orderNumber, email } = parsed.data
  const prisma = getPrisma()

  try {
    const viewer = await getCurrentUser().catch(() => null)
    const order = await prisma.order.findFirst({
      where: viewer
        ? {
            number: orderNumber,
            OR: [
              { email: { equals: email, mode: "insensitive" } },
              { userId: viewer.id },
            ],
          }
        : {
            number: orderNumber,
            email: { equals: email, mode: "insensitive" },
          },
      select: {
        id: true,
        number: true,
        status: true,
        email: true,
        user: { select: { name: true } },
        shippingAddress: true,
      },
    })

    if (!order) {
      return {
        status: "error",
        message: "We couldn’t find an order matching that order number and email. Please check your confirmation email and try again.",
      }
    }

    const reference = formatOrderNumber(order.number)

    if (order.status === "CANCELLED") {
      return {
        status: "error",
        message: `Order ${reference} has been cancelled and is not eligible for a return or exchange.`,
      }
    }

    if (order.status === "PENDING") {
      return {
        status: "error",
        message: `Order ${reference} is still pending payment confirmation and cannot be returned yet.`,
      }
    }

    const addr =
      order.shippingAddress && typeof order.shippingAddress === "object" && !Array.isArray(order.shippingAddress)
        ? (order.shippingAddress as Record<string, unknown>)
        : null
    const customerName =
      (typeof addr?.name === "string" && addr.name.trim()) ||
      order.user?.name ||
      "Customer"

    const created = await prisma.contactMessage.create({
      data: {
        name: customerName,
        email,
        subject: "returns",
        message: `Return / exchange request submitted via the Returns & Exchanges page for order ${reference} (current status: ${order.status}).`,
      },
      select: { id: true },
    })

    after(() => notifyContactMessage(created.id))

    return {
      status: "success",
      message: `Your return/exchange request for order ${reference} has been received. Our team will email you at ${email} within 24 hours with next steps.`,
    }
  } catch (error) {
    console.error("[returns] failed to process return request", error)
    return {
      status: "error",
      message: "We couldn’t process your request right now. Please try again or email info@suos.in.",
    }
  }
}
