import { Prisma } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { recordAuditLog } from "@/core/audit/audit.service";
import { notFound, validationError } from "@/core/errors";
import {
  requireLocationAccess,
  requireModulePermission,
  type TenantContext,
} from "@/core/rbac/permissions";
import { applyStockMovement } from "@/modules/inventory/inventory.service";
import { calculateSaleTotals } from "./sales.math";
import type { z } from "zod";
import type {
  createSaleSchema,
  listSalesQuerySchema,
  voidSaleSchema,
} from "./validators";

function generateTransactionNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `INV-${y}${m}${d}-${rand}`;
}

export async function createSale(
  ctx: TenantContext,
  input: z.infer<typeof createSaleSchema>
) {
  requireModulePermission(ctx, "canCreateSale");
  requireLocationAccess(ctx, input.locationId);

  // Idempotency check (PRD US-08 & Rule #11): prevent duplicate sale & stock deduction on retry
  if (input.idempotencyKey) {
    const existing = await prisma.salesTransaction.findUnique({
      where: {
        tenantId_idempotencyKey: {
          tenantId: ctx.tenantId,
          idempotencyKey: input.idempotencyKey,
        },
      },
      include: {
        location: { select: { id: true, name: true, code: true } },
        items: true,
      },
    });
    if (existing) {
      return {
        transaction: {
          ...existing,
          subtotalAmount: Number(existing.subtotalAmount),
          discountAmount: Number(existing.discountAmount),
          totalAmount: Number(existing.totalAmount),
        },
        idempotentReplay: true,
      };
    }
  }

  return prisma.$transaction(async (tx) => {
    const location = await tx.location.findFirst({
      where: { id: input.locationId, tenantId: ctx.tenantId, isActive: true },
      select: { id: true, name: true },
    });
    if (!location) {
      throw notFound("Lokasi transaksi tidak ditemukan atau tidak aktif.");
    }

    const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
    const products = await tx.product.findMany({
      where: {
        tenantId: ctx.tenantId,
        id: { in: productIds },
        isActive: true,
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    if (productMap.size !== productIds.length) {
      throw validationError(
        "Satu atau lebih produk tidak ditemukan atau sudah dinonaktifkan."
      );
    }

    let totals;
    try {
      totals = calculateSaleTotals(
        input.items.map((item) => {
          const p = productMap.get(item.productId)!;
          return {
            productId: p.id,
            unitPrice: Number(p.sellingPrice),
            quantity: item.quantity,
            discountType: item.discountType,
            discountValue: item.discountValue,
          };
        }),
        input.discountType,
        input.discountValue
      );
    } catch (e) {
      throw validationError((e as Error).message);
    }

    const transactionNumber = generateTransactionNumber();

    const transaction = await tx.salesTransaction.create({
      data: {
        tenantId: ctx.tenantId,
        locationId: input.locationId,
        cashierId: ctx.userId,
        transactionNumber,
        idempotencyKey: input.idempotencyKey ?? null,
        status: "COMPLETED",
        paymentStatus: input.paymentStatus,
        paymentMethod: input.paymentMethod,
        subtotalAmount: totals.subtotalAmount,
        discountType: input.discountType,
        discountValue: input.discountValue,
        discountAmount: totals.discountAmount,
        totalAmount: totals.totalAmount,
        notes: input.notes || null,
        items: {
          create: totals.items.map((item) => {
            const p = productMap.get(item.productId)!;
            return {
              productId: p.id,
              skuSnapshot: p.sku,
              productNameSnapshot: p.name,
              unitSnapshot: p.unit,
              unitPriceSnapshot: item.unitPrice,
              quantity: item.quantity,
              discountType: item.discountType,
              discountValue: item.discountValue,
              discountAmount: item.discountAmount,
              lineTotal: item.lineTotal,
            };
          }),
        },
      },
      include: {
        location: { select: { id: true, name: true, code: true } },
        items: true,
      },
    });

    // Atomic stock deduction per item
    for (const item of totals.items) {
      await applyStockMovement(tx, {
        tenantId: ctx.tenantId,
        locationId: input.locationId,
        productId: item.productId,
        actorId: ctx.userId,
        type: "SALE",
        quantityDelta: -item.quantity,
        reason: `Penjualan ${transaction.transactionNumber}`,
        referenceType: "SALE",
        referenceId: transaction.id,
      });
    }

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "SALE_COMPLETED",
        entityType: "SalesTransaction",
        entityId: transaction.id,
        summary: `Transaksi ${transaction.transactionNumber} selesai (${totals.totalAmount}).`,
        metadata: {
          locationId: input.locationId,
          totalAmount: totals.totalAmount,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paymentStatus,
        },
      },
      tx
    );

    return {
      transaction: {
        ...transaction,
        subtotalAmount: Number(transaction.subtotalAmount),
        discountAmount: Number(transaction.discountAmount),
        totalAmount: Number(transaction.totalAmount),
      },
      idempotentReplay: false,
    };
  });
}

export async function listSales(
  ctx: TenantContext,
  query: z.infer<typeof listSalesQuerySchema>
) {
  let locationFilter: Prisma.SalesTransactionWhereInput["locationId"];
  if (query.locationId) {
    requireLocationAccess(ctx, query.locationId);
    locationFilter = query.locationId;
  } else if (ctx.role !== "OWNER" && ctx.locationScopeMode !== "ALL") {
    locationFilter = { in: ctx.allowedLocationIds };
  }

  const createdAtFilter: Prisma.DateTimeFilter = {};
  if (query.dateFrom) {
    createdAtFilter.gte = new Date(query.dateFrom);
  }
  if (query.dateTo) {
    const end = new Date(query.dateTo);
    end.setUTCHours(23, 59, 59, 999);
    createdAtFilter.lte = end;
  }

  const where: Prisma.SalesTransactionWhereInput = {
    tenantId: ctx.tenantId,
    ...(locationFilter ? { locationId: locationFilter } : {}),
    ...(query.status !== "all" ? { status: query.status } : {}),
    ...(query.search
      ? {
          transactionNumber: {
            contains: query.search,
            mode: "insensitive",
          },
        }
      : {}),
    ...(query.dateFrom || query.dateTo ? { createdAt: createdAtFilter } : {}),
  };

  const skip = (query.page - 1) * query.pageSize;

  const [items, total] = await Promise.all([
    prisma.salesTransaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
      include: {
        location: { select: { id: true, name: true, code: true } },
        cashier: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.salesTransaction.count({ where }),
  ]);

  return {
    items: items.map((s) => ({
      ...s,
      subtotalAmount: Number(s.subtotalAmount),
      discountAmount: Number(s.discountAmount),
      totalAmount: Number(s.totalAmount),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getSaleDetail(ctx: TenantContext, saleId: string) {
  const sale = await prisma.salesTransaction.findFirst({
    where: { id: saleId, tenantId: ctx.tenantId },
    include: {
      location: { select: { id: true, name: true, code: true } },
      cashier: { select: { id: true, name: true, email: true } },
      voidedBy: { select: { id: true, name: true, email: true } },
      items: true,
    },
  });

  if (!sale) {
    throw notFound("Transaksi penjualan tidak ditemukan.");
  }

  requireLocationAccess(ctx, sale.locationId);

  return {
    ...sale,
    subtotalAmount: Number(sale.subtotalAmount),
    discountValue: Number(sale.discountValue),
    discountAmount: Number(sale.discountAmount),
    totalAmount: Number(sale.totalAmount),
    items: sale.items.map((i) => ({
      ...i,
      unitPriceSnapshot: Number(i.unitPriceSnapshot),
      quantity: Number(i.quantity),
      discountValue: Number(i.discountValue),
      discountAmount: Number(i.discountAmount),
      lineTotal: Number(i.lineTotal),
    })),
  };
}

export async function voidSale(
  ctx: TenantContext,
  saleId: string,
  input: z.infer<typeof voidSaleSchema>
) {
  requireModulePermission(ctx, "canVoidSale");

  return prisma.$transaction(async (tx) => {
    const sale = await tx.salesTransaction.findFirst({
      where: { id: saleId, tenantId: ctx.tenantId },
      include: { items: true },
    });
    if (!sale) {
      throw notFound("Transaksi penjualan tidak ditemukan.");
    }

    requireLocationAccess(ctx, sale.locationId);

    if (sale.status === "VOIDED") {
      throw validationError("Transaksi sudah dibatalkan (VOIDED) sebelumnya.");
    }

    const updated = await tx.salesTransaction.update({
      where: { id: sale.id },
      data: {
        status: "VOIDED",
        voidReason: input.voidReason,
        voidedById: ctx.userId,
        voidedAt: new Date(),
      },
    });

    // Reverse stock deduction atomically
    for (const item of sale.items) {
      await applyStockMovement(tx, {
        tenantId: ctx.tenantId,
        locationId: sale.locationId,
        productId: item.productId,
        actorId: ctx.userId,
        type: "VOID_REVERSAL",
        quantityDelta: Number(item.quantity),
        reason: `Void transaksi ${sale.transactionNumber}: ${input.voidReason}`,
        referenceType: "SALE_VOID",
        referenceId: sale.id,
      });
    }

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "SALE_VOIDED",
        entityType: "SalesTransaction",
        entityId: sale.id,
        summary: `Transaksi ${sale.transactionNumber} dibatalkan (void): ${input.voidReason}.`,
        metadata: {
          voidReason: input.voidReason,
          totalAmount: Number(sale.totalAmount),
        },
      },
      tx
    );

    return updated;
  });
}
