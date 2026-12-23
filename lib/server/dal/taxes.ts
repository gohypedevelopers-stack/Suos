import "server-only"

import { requirePermission, assertPermission } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"

import {
  calculateGst,
  GST_SLABS,
  orderLineGst,
  orderPaidShare,
  INDIAN_STATES,
  numberToWordsINR,
  type IndianStateName,
  type MonthlyGstAnalytics,
  type MonthlyGstLedgerRow,
  type MonthlyGstOrder,
  type MonthlyGstOrderItem,
  type TaxCalculationResult,
  type TaxSettingData,
  type TaxSlab,
} from "@/lib/taxes"

export {
  calculateGst,
  GST_SLABS,
  INDIAN_STATES,
  numberToWordsINR,
  type IndianStateName,
  type MonthlyGstAnalytics,
  type MonthlyGstLedgerRow,
  type MonthlyGstOrder,
  type MonthlyGstOrderItem,
  type TaxCalculationResult,
  type TaxSettingData,
  type TaxSlab,
}

export const DEFAULT_TAX_SETTINGS: TaxSettingData = {
  id: "default",
  originState: "Delhi",
  gstin: "07AABCS1429B1Z1",
  defaultGstRate: 12.0,
  priceInclusive: true,
  defaultHsn: "6203",
  updatedAt: new Date().toISOString(),
}

export async function getTaxSettings(): Promise<TaxSettingData> {
  try {
    const prisma = getPrisma()
    let setting = await prisma.taxSetting.findUnique({
      where: { id: "default" },
    })

    if (!setting) {
      setting = await prisma.taxSetting.create({
        data: {
          id: "default",
          originState: "Delhi",
          gstin: "07AABCS1429B1Z1",
          defaultGstRate: 12.0,
          priceInclusive: true,
          defaultHsn: "6203",
        },
      })
    }

    return {
      id: setting.id,
      originState: setting.originState,
      gstin: setting.gstin,
      defaultGstRate: Number(setting.defaultGstRate),
      priceInclusive: setting.priceInclusive,
      defaultHsn: setting.defaultHsn,
      updatedAt: setting.updatedAt.toISOString(),
    }
  } catch (error) {
    console.warn("Could not query tax_settings from database, using defaults:", error)
    return { ...DEFAULT_TAX_SETTINGS }
  }
}

export type StorefrontTaxRates = {
  priceInclusive: boolean
  originState: string
  defaultRate: number
  /** GST % per product id, as checkout applies it. */
  rates: Record<string, number>
}

/**
 * The GST rates checkout uses for these products (each product's own rate,
 * 0 if tax-exempt, else the store default), so the bag can show the same GST
 * the order will record. Rates aren't private, so no sign-in is needed.
 */
export async function getStorefrontTaxRates(productIds: string[]): Promise<StorefrontTaxRates> {
  const prisma = getPrisma()
  const [setting, products] = await Promise.all([
    prisma.taxSetting.findFirst({ select: { defaultGstRate: true, priceInclusive: true, originState: true } }),
    productIds.length
      ? prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, taxRate: true, isTaxExempt: true },
        })
      : Promise.resolve([]),
  ])
  const defaultRate = setting?.defaultGstRate ? Number(setting.defaultGstRate) : 12
  return {
    priceInclusive: setting?.priceInclusive ?? true,
    originState: setting?.originState ?? "Delhi",
    defaultRate,
    rates: Object.fromEntries(
      products.map((product) => [
        product.id,
        product.isTaxExempt ? 0 : product.taxRate !== null ? Number(product.taxRate) : defaultRate,
      ]),
    ),
  }
}

export async function updateTaxSettings(input: {
  originState?: string
  gstin?: string
  defaultGstRate?: number
  priceInclusive?: boolean
  defaultHsn?: string
}): Promise<TaxSettingData> {
  await assertPermission("taxes.manage")
  const prisma = getPrisma()

  try {
    const setting = await prisma.taxSetting.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        originState: input.originState ?? "Delhi",
        gstin: input.gstin ?? "",
        defaultGstRate: input.defaultGstRate ?? 12.0,
        priceInclusive: input.priceInclusive ?? true,
        defaultHsn: input.defaultHsn ?? "6203",
      },
      update: {
        ...(input.originState !== undefined && { originState: input.originState }),
        ...(input.gstin !== undefined && { gstin: input.gstin }),
        ...(input.defaultGstRate !== undefined && { defaultGstRate: input.defaultGstRate }),
        ...(input.priceInclusive !== undefined && { priceInclusive: input.priceInclusive }),
        ...(input.defaultHsn !== undefined && { defaultHsn: input.defaultHsn }),
      },
    })

    return {
      id: setting.id,
      originState: setting.originState,
      gstin: setting.gstin,
      defaultGstRate: Number(setting.defaultGstRate),
      priceInclusive: setting.priceInclusive,
      defaultHsn: setting.defaultHsn,
      updatedAt: setting.updatedAt.toISOString(),
    }
  } catch (error) {
    console.error("Failed to update tax settings in database:", error)
    return {
      ...DEFAULT_TAX_SETTINGS,
      ...input,
      updatedAt: new Date().toISOString(),
    }
  }
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

export function getEmptyGstAnalytics(targetYear?: number): MonthlyGstAnalytics {
  const currentYear = targetYear ?? new Date().getFullYear()
  const monthsMap: MonthlyGstLedgerRow[] = []
  for (let m = 1; m <= 12; m++) {
    const monthKey = `${currentYear}-${String(m).padStart(2, "0")}`
    monthsMap.push({
      month: m,
      monthKey,
      monthName: `${MONTH_NAMES[m - 1]} ${currentYear}`,
      year: currentYear,
      orderCount: 0,
      grossSales: 0,
      taxableSales: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalGst: 0,
      products: [],
      states: [],
      orders: [],
    })
  }

  return {
    year: currentYear,
    availableYears: [currentYear],
    summary: {
      grossSales: 0,
      taxableSales: 0,
      totalGst: 0,
      totalCgst: 0,
      totalSgst: 0,
      totalIgst: 0,
      orderCount: 0,
      averageGstPerOrder: 0,
    },
    monthlyLedger: monthsMap,
    productSummaries: [],
    settings: { ...DEFAULT_TAX_SETTINGS },
  }
}

export async function getMonthlyGstAnalytics(targetYear?: number): Promise<MonthlyGstAnalytics> {
  await requirePermission("taxes.view")
  const prisma = getPrisma()
  const settings = await getTaxSettings()

  const currentYear = targetYear ?? new Date().getFullYear()

  // Fetch orders with primary query, falling back gracefully if custom columns don't exist yet
  let orders: any[] = []
  try {
    orders = await prisma.order.findMany({
      where: {
        status: { not: "CANCELLED" },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          include: {
            variant: {
              include: {
                product: {
                  select: {
                    id: true,
                    title: true,
                    taxRate: true,
                    hsnCode: true,
                    isTaxExempt: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })
  } catch (dbErr) {
    console.warn("Primary orders query for GST failed, trying fallback without tax columns:", dbErr)
    try {
      orders = await prisma.order.findMany({
        where: {
          status: { not: "CANCELLED" },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })
    } catch (err2) {
      console.error("Orders query completely failed:", err2)
      return getEmptyGstAnalytics(currentYear)
    }
  }

  // Determine available years from orders
  const yearSet = new Set<number>()
  yearSet.add(new Date().getFullYear())
  for (const o of orders) {
    if (o?.createdAt) {
      yearSet.add(new Date(o.createdAt).getFullYear())
    }
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a)

  // Initialize all 12 months for targetYear
  const monthsMap = new Map<number, MonthlyGstLedgerRow>()
  for (let m = 1; m <= 12; m++) {
    const monthKey = `${currentYear}-${String(m).padStart(2, "0")}`
    monthsMap.set(m, {
      month: m,
      monthKey,
      monthName: `${MONTH_NAMES[m - 1]} ${currentYear}`,
      year: currentYear,
      orderCount: 0,
      grossSales: 0,
      taxableSales: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalGst: 0,
      products: [],
      states: [],
      orders: [],
    })
  }

  const productAggMap = new Map<
    string,
    {
      title: string
      hsn: string
      totalUnits: number
      taxableSales: number
      totalGst: number
      gstRate: number
    }
  >()

  let sumGross = 0
  let sumTaxable = 0
  let sumGst = 0
  let sumCgst = 0
  let sumSgst = 0
  let sumIgst = 0
  let sumOrders = 0

  for (const order of orders) {
    const oDate = new Date(order.createdAt)
    if (oDate.getFullYear() !== currentYear) continue

    const monthNum = oDate.getMonth() + 1
    const monthData = monthsMap.get(monthNum)
    if (!monthData) continue

    monthData.orderCount += 1
    sumOrders += 1
    let shippingAddr: Record<string, unknown> = {}
    if (typeof order.shippingAddress === "string") {
      try {
        shippingAddr = JSON.parse(order.shippingAddress)
      } catch {
        shippingAddr = {}
      }
    } else if (order.shippingAddress && typeof order.shippingAddress === "object") {
      shippingAddr = order.shippingAddress as Record<string, unknown>
    }

    const destinationState =
      typeof shippingAddr.state === "string" && shippingAddr.state.trim().length > 0
        ? shippingAddr.state.trim()
        : settings.originState

    const orderSubtotal = Number(order.subtotal || order.total)
    const orderDiscount = Number(order.discount ?? 0)
    // GST is on what the customer paid: each line's share of the discounted
    // amount, at the rate saved on the order (as checkout worked it out).
    const paidShare = orderPaidShare(orderSubtotal, orderDiscount)

    const lines: Array<{ productId: string | undefined; item: MonthlyGstOrderItem }> = (order.items || []).map((it: any) => {
      const prod = it.variant?.product
      const gst = orderLineGst(
        {
          total: Number(it.total),
          taxRate: it.taxRate !== null && it.taxRate !== undefined ? Number(it.taxRate) : null,
          product: prod
            ? {
                taxRate: prod.taxRate !== null && prod.taxRate !== undefined ? Number(prod.taxRate) : null,
                isTaxExempt: Boolean(prod.isTaxExempt),
              }
            : null,
        },
        paidShare,
        settings,
        destinationState,
      )
      return {
        productId: prod?.id,
        item: {
          id: it.id,
          title: it.title,
          sku: it.sku,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          total: Number(it.total),
          hsnCode: it.hsnCode || prod?.hsnCode || settings.defaultHsn,
          taxRate: gst.gstRate,
          taxableAmount: gst.taxableAmount,
          cgst: gst.cgst,
          sgst: gst.sgst,
          igst: gst.igst,
          tax: gst.totalGst,
        },
      }
    })
    const orderItemsMapped = lines.map((line) => line.item)

    let orderTaxable = 0
    let orderGst = 0
    let orderCgst = 0
    let orderSgst = 0
    let orderIgst = 0

    if (lines.length > 0) {
      for (const { productId, item } of lines) {
        orderTaxable += item.taxableAmount
        orderGst += item.tax
        orderCgst += item.cgst
        orderSgst += item.sgst
        orderIgst += item.igst

        // Product in month
        const existingP = monthData.products.find((p) => p.title === item.title)
        if (existingP) {
          existingP.quantity += item.quantity
          existingP.taxableAmount = Number((existingP.taxableAmount + item.taxableAmount).toFixed(2))
          existingP.gstAmount = Number((existingP.gstAmount + item.tax).toFixed(2))
        } else {
          monthData.products.push({
            id: productId ?? item.title,
            title: item.title,
            hsn: item.hsnCode,
            quantity: item.quantity,
            taxableAmount: item.taxableAmount,
            gstRate: item.taxRate,
            gstAmount: item.tax,
          })
        }

        // Global product aggregation
        const existingGlobal = productAggMap.get(item.title)
        if (existingGlobal) {
          existingGlobal.totalUnits += item.quantity
          existingGlobal.taxableSales = Number((existingGlobal.taxableSales + item.taxableAmount).toFixed(2))
          existingGlobal.totalGst = Number((existingGlobal.totalGst + item.tax).toFixed(2))
        } else {
          productAggMap.set(item.title, {
            title: item.title,
            hsn: item.hsnCode,
            totalUnits: item.quantity,
            taxableSales: item.taxableAmount,
            totalGst: item.tax,
            gstRate: item.taxRate,
          })
        }
      }
    } else {
      // Fallback for orders without item details
      const fallbackCalc = calculateGst(
        Number((orderSubtotal * paidShare).toFixed(2)),
        settings.defaultGstRate,
        settings.priceInclusive,
        settings.originState,
        destinationState
      )
      orderTaxable = fallbackCalc.taxableAmount
      orderGst = fallbackCalc.totalGst
      orderCgst = fallbackCalc.cgst
      orderSgst = fallbackCalc.sgst
      orderIgst = fallbackCalc.igst
    }

    monthData.grossSales = Number((monthData.grossSales + orderSubtotal).toFixed(2))
    monthData.taxableSales = Number((monthData.taxableSales + orderTaxable).toFixed(2))
    monthData.cgst = Number((monthData.cgst + orderCgst).toFixed(2))
    monthData.sgst = Number((monthData.sgst + orderSgst).toFixed(2))
    monthData.igst = Number((monthData.igst + orderIgst).toFixed(2))
    monthData.totalGst = Number((monthData.totalGst + orderGst).toFixed(2))

    // State breakdown in month
    const isIntra = destinationState.toLowerCase() === settings.originState.toLowerCase()
    const existingState = monthData.states.find(
      (s) => s.state.toLowerCase() === destinationState.toLowerCase()
    )
    if (existingState) {
      existingState.orderCount += 1
      existingState.taxableAmount = Number((existingState.taxableAmount + orderTaxable).toFixed(2))
      existingState.cgst = Number((existingState.cgst + orderCgst).toFixed(2))
      existingState.sgst = Number((existingState.sgst + orderSgst).toFixed(2))
      existingState.igst = Number((existingState.igst + orderIgst).toFixed(2))
      existingState.totalGst = Number((existingState.totalGst + orderGst).toFixed(2))
    } else {
      monthData.states.push({
        state: destinationState,
        isIntraState: isIntra,
        orderCount: 1,
        taxableAmount: Number(orderTaxable.toFixed(2)),
        cgst: Number(orderCgst.toFixed(2)),
        sgst: Number(orderSgst.toFixed(2)),
        igst: Number(orderIgst.toFixed(2)),
        totalGst: Number(orderGst.toFixed(2)),
      })
    }

    monthData.orders.push({
      id: order.id,
      number: order.number,
      createdAt: order.createdAt.toISOString(),
      customerName: order.user?.name || "Guest Customer",
      email: order.email,
      state: destinationState,
      isIntraState: isIntra,
      taxableAmount: Number(orderTaxable.toFixed(2)),
      cgst: Number(orderCgst.toFixed(2)),
      sgst: Number(orderSgst.toFixed(2)),
      igst: Number(orderIgst.toFixed(2)),
      totalGst: Number(orderGst.toFixed(2)),
      total: Number(order.total),
      subtotal: orderSubtotal,
      discount: orderDiscount,
      shipping: Number(order.shipping ?? 0),
      items: orderItemsMapped,
      shippingAddress: (order.shippingAddress as any) ?? null,
    })

    sumGross += orderSubtotal
    sumTaxable += orderTaxable
    sumGst += orderGst
    sumCgst += orderCgst
    sumSgst += orderSgst
    sumIgst += orderIgst
  }

  const monthlyLedger = Array.from(monthsMap.values())
  const productSummaries = Array.from(productAggMap.values()).sort(
    (a, b) => b.totalGst - a.totalGst
  )

  return {
    year: currentYear,
    availableYears,
    summary: {
      grossSales: Number(sumGross.toFixed(2)),
      taxableSales: Number(sumTaxable.toFixed(2)),
      totalGst: Number(sumGst.toFixed(2)),
      totalCgst: Number(sumCgst.toFixed(2)),
      totalSgst: Number(sumSgst.toFixed(2)),
      totalIgst: Number(sumIgst.toFixed(2)),
      orderCount: sumOrders,
      averageGstPerOrder: sumOrders > 0 ? Number((sumGst / sumOrders).toFixed(2)) : 0,
    },
    monthlyLedger,
    productSummaries,
    settings,
  }
}
