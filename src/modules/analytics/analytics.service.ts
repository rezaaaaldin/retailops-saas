import { Prisma } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import {
  requireLocationAccess,
  requireModulePermission,
  type TenantContext,
} from "@/core/rbac/permissions";
import { isLowStock } from "@/modules/inventory/inventory.math";
import {
  buildCsvContent,
  computeAtv,
  computePeriodDeltaPercent,
} from "./analytics.math";
import type { z } from "zod";
import type { analyticsFilterSchema } from "./validators";

function resolveDateRange(dateFrom?: string, dateTo?: string) {
  const end = dateTo ? new Date(dateTo) : new Date();
  end.setUTCHours(23, 59, 59, 999);

  const start = dateFrom
    ? new Date(dateFrom)
    : new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
  start.setUTCHours(0, 0, 0, 0);

  const spanMs = Math.max(1, end.getTime() - start.getTime() + 1);
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - spanMs + 1);

  return { start, end, prevStart, prevEnd };
}

function resolveLocationScope(ctx: TenantContext, requestedLocationId?: string) {
  if (requestedLocationId) {
    requireLocationAccess(ctx, requestedLocationId);
    return { locationId: requestedLocationId };
  }
  if (ctx.role === "OWNER" || ctx.locationScopeMode === "ALL") {
    return {};
  }
  return { locationId: { in: ctx.allowedLocationIds } };
}

function getBucketKey(
  date: Date,
  granularity: "day" | "week" | "month",
  timezone: string
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";

  if (granularity === "month") {
    return `${y}-${m}`;
  }
  if (granularity === "week") {
    const localDate = new Date(`${y}-${m}-${d}T00:00:00Z`);
    const dayOfWeek = localDate.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    localDate.setUTCDate(localDate.getUTCDate() + diffToMonday);
    return localDate.toISOString().slice(0, 10);
  }
  return `${y}-${m}-${d}`;
}

export async function getSalesAnalytics(
  ctx: TenantContext,
  filter: z.infer<typeof analyticsFilterSchema>
) {
  requireModulePermission(ctx, "canViewReports");

  const { start, end, prevStart, prevEnd } = resolveDateRange(
    filter.dateFrom,
    filter.dateTo
  );
  const locationWhere = resolveLocationScope(ctx, filter.locationId);

  const baseWhere: Prisma.SalesTransactionWhereInput = {
    tenantId: ctx.tenantId,
    status: "COMPLETED",
    ...locationWhere,
  };

  const [currentSales, prevAggregate] = await Promise.all([
    prisma.salesTransaction.findMany({
      where: {
        ...baseWhere,
        createdAt: { gte: start, lte: end },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        locationId: true,
        subtotalAmount: true,
        discountAmount: true,
        totalAmount: true,
        createdAt: true,
        location: { select: { id: true, name: true, code: true } },
        items: {
          select: {
            productId: true,
            skuSnapshot: true,
            productNameSnapshot: true,
            unitPriceSnapshot: true,
            quantity: true,
            lineTotal: true,
          },
        },
      },
    }),
    prisma.salesTransaction.aggregate({
      where: {
        ...baseWhere,
        createdAt: { gte: prevStart, lte: prevEnd },
      },
      _sum: { totalAmount: true },
      _count: { id: true },
    }),
  ]);

  let grossSales = 0;
  let netSales = 0;
  let unitsSold = 0;
  const transactionCount = currentSales.length;

  const trendMap = new Map<
    string,
    { period: string; netSales: number; transactionCount: number }
  >();
  const productMap = new Map<
    string,
    {
      productId: string;
      sku: string;
      name: string;
      unitsSold: number;
      netSales: number;
    }
  >();
  const branchMap = new Map<
    string,
    {
      locationId: string;
      locationName: string;
      locationCode: string;
      netSales: number;
      transactionCount: number;
      unitsSold: number;
    }
  >();

  for (const sale of currentSales) {
    const saleNet = Number(sale.totalAmount);
    netSales += saleNet;

    const bucket = getBucketKey(sale.createdAt, filter.granularity, ctx.timezone);
    const existingTrend = trendMap.get(bucket) ?? {
      period: bucket,
      netSales: 0,
      transactionCount: 0,
    };
    existingTrend.netSales = Number((existingTrend.netSales + saleNet).toFixed(2));
    existingTrend.transactionCount += 1;
    trendMap.set(bucket, existingTrend);

    const branch = branchMap.get(sale.locationId) ?? {
      locationId: sale.locationId,
      locationName: sale.location.name,
      locationCode: sale.location.code,
      netSales: 0,
      transactionCount: 0,
      unitsSold: 0,
    };
    branch.netSales = Number((branch.netSales + saleNet).toFixed(2));
    branch.transactionCount += 1;

    for (const item of sale.items) {
      const qty = Number(item.quantity);
      const itemGross = Number(item.unitPriceSnapshot) * qty;
      const itemNet = Number(item.lineTotal);
      grossSales += itemGross;
      unitsSold += qty;
      branch.unitsSold = Number((branch.unitsSold + qty).toFixed(3));

      const prod = productMap.get(item.productId) ?? {
        productId: item.productId,
        sku: item.skuSnapshot,
        name: item.productNameSnapshot,
        unitsSold: 0,
        netSales: 0,
      };
      prod.unitsSold = Number((prod.unitsSold + qty).toFixed(3));
      prod.netSales = Number((prod.netSales + itemNet).toFixed(2));
      productMap.set(item.productId, prod);
    }

    branchMap.set(sale.locationId, branch);
  }

  grossSales = Number(grossSales.toFixed(2));
  netSales = Number(netSales.toFixed(2));
  unitsSold = Number(unitsSold.toFixed(3));
  const averageTransactionValue = computeAtv(netSales, transactionCount);

  const prevNetSales = Number(prevAggregate._sum.totalAmount ?? 0);
  const prevTransactionCount = prevAggregate._count.id;

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.netSales - a.netSales)
    .slice(0, 10);

  const branchComparison = ctx.isMultiBranch
    ? Array.from(branchMap.values())
        .map((b) => ({
          ...b,
          averageTransactionValue: computeAtv(b.netSales, b.transactionCount),
        }))
        .sort((a, b) => b.netSales - a.netSales)
    : [];

  return {
    range: {
      dateFrom: start.toISOString().slice(0, 10),
      dateTo: end.toISOString().slice(0, 10),
      granularity: filter.granularity,
    },
    summary: {
      grossSales,
      netSales,
      transactionCount,
      averageTransactionValue,
      unitsSold,
      netSalesDeltaPct: computePeriodDeltaPercent(netSales, prevNetSales),
      transactionCountDeltaPct: computePeriodDeltaPercent(
        transactionCount,
        prevTransactionCount
      ),
    },
    trend: Array.from(trendMap.values()),
    topProducts,
    branchComparison,
  };
}

export async function getInventoryAnalytics(
  ctx: TenantContext,
  filter: z.infer<typeof analyticsFilterSchema>
) {
  requireModulePermission(ctx, "canViewReports");

  const { start, end } = resolveDateRange(filter.dateFrom, filter.dateTo);
  const locationWhere = resolveLocationScope(ctx, filter.locationId);

  const [balances, movements] = await Promise.all([
    prisma.stockBalance.findMany({
      where: {
        tenantId: ctx.tenantId,
        ...locationWhere,
      },
      include: {
        location: { select: { id: true, name: true, code: true } },
        product: { select: { id: true, sku: true, name: true, unit: true } },
      },
      orderBy: [{ location: { name: "asc" } }, { product: { name: "asc" } }],
    }),
    prisma.stockMovement.groupBy({
      by: ["type"],
      where: {
        tenantId: ctx.tenantId,
        ...locationWhere,
        createdAt: { gte: start, lte: end },
      },
      _sum: { quantityDelta: true },
      _count: { id: true },
    }),
  ]);

  let totalUnits = 0;
  let estimatedOperationalValue = 0;
  let hasCostData = false;

  const mappedBalances = balances.map((b) => {
    const qty = Number(b.quantity);
    const min = Number(b.minStock);
    const avgCost = b.averageCost !== null ? Number(b.averageCost) : null;
    totalUnits += qty;
    if (avgCost !== null && qty > 0) {
      hasCostData = true;
      estimatedOperationalValue += qty * avgCost;
    }
    return {
      id: b.id,
      locationName: b.location.name,
      locationCode: b.location.code,
      sku: b.product.sku,
      productName: b.product.name,
      unit: b.product.unit,
      quantity: qty,
      minStock: min,
      isLowStock: isLowStock(qty, min),
      averageCost: avgCost,
    };
  });

  const lowStockItems = mappedBalances.filter((b) => b.isLowStock);

  return {
    summary: {
      totalRecords: mappedBalances.length,
      totalUnits: Number(totalUnits.toFixed(3)),
      lowStockCount: lowStockItems.length,
      estimatedOperationalValue: hasCostData
        ? Number(estimatedOperationalValue.toFixed(2))
        : null,
    },
    lowStockItems,
    balances: mappedBalances,
    movementSummary: movements.map((m) => ({
      type: m.type,
      count: m._count.id,
      totalQuantityDelta: Number(m._sum.quantityDelta ?? 0),
    })),
  };
}

export async function exportSalesCsv(
  ctx: TenantContext,
  filter: z.infer<typeof analyticsFilterSchema>
) {
  const report = await getSalesAnalytics(ctx, filter);
  const headers = [
    "Periode",
    "Jumlah Transaksi",
    `Penjualan Bersih (${ctx.currency})`,
  ];
  const rows = report.trend.map((t) => [
    t.period,
    t.transactionCount,
    t.netSales,
  ]);
  return buildCsvContent(headers, rows);
}

export async function exportInventoryCsv(
  ctx: TenantContext,
  filter: z.infer<typeof analyticsFilterSchema>
) {
  const report = await getInventoryAnalytics(ctx, filter);
  const headers = [
    "Lokasi",
    "Kode Lokasi",
    "SKU",
    "Nama Produk",
    "Stok Tersedia",
    "Satuan",
    "Minimum Stok",
    "Status Stok",
  ];
  const rows = report.balances.map((b) => [
    b.locationName,
    b.locationCode,
    b.sku,
    b.productName,
    b.quantity,
    b.unit,
    b.minStock,
    b.isLowStock ? "Stok Rendah" : "Aman",
  ]);
  return buildCsvContent(headers, rows);
}
