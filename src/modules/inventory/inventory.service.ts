import { Prisma, type StockMovementType } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { recordAuditLog } from "@/core/audit/audit.service";
import { forbidden, notFound, validationError } from "@/core/errors";
import {
  requireLocationAccess,
  requireModulePermission,
  type TenantContext,
} from "@/core/rbac/permissions";
import {
  calculateWeightedAverageCost,
  computeNextBalance,
  isLowStock,
} from "./inventory.math";
import type { z } from "zod";
import type {
  createTransferSchema,
  listMovementsQuerySchema,
  listStockQuerySchema,
  stockMovementActionSchema,
  updateMinStockSchema,
} from "./validators";

async function resolveDefaultWarehouse(
  tx: Prisma.TransactionClient,
  tenantId: string,
  locationId: string
) {
  const location = await tx.location.findFirst({
    where: { id: locationId, tenantId, isActive: true },
    select: { id: true, name: true },
  });
  if (!location) {
    throw notFound("Lokasi operasional tidak ditemukan atau tidak aktif.");
  }

  let warehouse = await tx.warehouse.findFirst({
    where: { tenantId, locationId, isDefault: true },
    select: { id: true },
  });

  if (!warehouse) {
    warehouse = await tx.warehouse.create({
      data: {
        tenantId,
        locationId,
        name: `Gudang ${location.name}`,
        isDefault: true,
        isActive: true,
      },
      select: { id: true },
    });
  }

  return warehouse.id;
}

export interface ApplyStockMovementParams {
  tenantId: string;
  locationId: string;
  productId: string;
  actorId: string;
  type: StockMovementType;
  quantityDelta: number;
  unitCost?: number;
  supplierId?: string | null;
  reason?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
}

/**
 * Atomic, ledger-first stock mutation helper.
 * Locks the StockBalance row with FOR UPDATE inside the caller's transaction,
 * checks negative stock policy, updates balance, and appends an immutable StockMovement.
 */
export async function applyStockMovement(
  tx: Prisma.TransactionClient,
  params: ApplyStockMovementParams
) {
  const tenant = await tx.tenant.findUnique({
    where: { id: params.tenantId },
    select: { allowNegativeStock: true },
  });
  if (!tenant) {
    throw notFound("Perusahaan tidak ditemukan.");
  }

  const product = await tx.product.findFirst({
    where: { id: params.productId, tenantId: params.tenantId },
    select: { id: true, name: true, sku: true },
  });
  if (!product) {
    throw notFound("Produk tidak ditemukan pada perusahaan ini.");
  }

  const warehouseId = await resolveDefaultWarehouse(
    tx,
    params.tenantId,
    params.locationId
  );

  // Ensure row exists before locking
  await tx.stockBalance.upsert({
    where: {
      tenantId_locationId_productId: {
        tenantId: params.tenantId,
        locationId: params.locationId,
        productId: params.productId,
      },
    },
    create: {
      tenantId: params.tenantId,
      locationId: params.locationId,
      warehouseId,
      productId: params.productId,
      quantity: 0,
      minStock: 0,
    },
    update: {},
  });

  // Row-level lock to prevent concurrent overselling / race conditions
  const lockedRows = await tx.$queryRaw<
    Array<{ id: string; quantity: Prisma.Decimal; averageCost: Prisma.Decimal | null }>
  >`
    SELECT "id", "quantity", "averageCost"
    FROM "StockBalance"
    WHERE "tenantId" = ${params.tenantId}
      AND "locationId" = ${params.locationId}
      AND "productId" = ${params.productId}
    FOR UPDATE
  `;

  const locked = lockedRows[0];
  if (!locked) {
    throw notFound("Saldo stok gagal dikunci.");
  }

  const currentQty = Number(locked.quantity);
  const currentAvgCost =
    locked.averageCost !== null ? Number(locked.averageCost) : null;

  const balanceCheck = computeNextBalance(
    currentQty,
    params.quantityDelta,
    tenant.allowNegativeStock
  );

  if (!balanceCheck.ok) {
    throw validationError(`${product.name} (${product.sku}): ${balanceCheck.error}`);
  }

  const nextAvgCost =
    params.quantityDelta > 0
      ? calculateWeightedAverageCost(
          currentQty,
          currentAvgCost,
          params.quantityDelta,
          params.unitCost
        )
      : currentAvgCost;

  const updatedBalance = await tx.stockBalance.update({
    where: { id: locked.id },
    data: {
      quantity: balanceCheck.nextQty,
      averageCost: nextAvgCost,
    },
  });

  const movement = await tx.stockMovement.create({
    data: {
      tenantId: params.tenantId,
      locationId: params.locationId,
      warehouseId,
      productId: params.productId,
      supplierId: params.supplierId ?? null,
      actorId: params.actorId,
      type: params.type,
      quantityDelta: params.quantityDelta,
      balanceAfter: balanceCheck.nextQty,
      unitCost: params.unitCost ?? null,
      reason: params.reason ?? null,
      referenceType: params.referenceType ?? null,
      referenceId: params.referenceId ?? null,
    },
  });

  return { balance: updatedBalance, movement, product };
}

function getLocationFilter(
  ctx: TenantContext,
  requestedLocationId?: string
): { in?: string[] } | string {
  if (requestedLocationId) {
    requireLocationAccess(ctx, requestedLocationId);
    return requestedLocationId;
  }
  if (ctx.role === "OWNER" || ctx.locationScopeMode === "ALL") {
    return {};
  }
  return { in: ctx.allowedLocationIds };
}

export async function listStockBalances(
  ctx: TenantContext,
  query: z.infer<typeof listStockQuerySchema>
) {
  const locationFilter = getLocationFilter(ctx, query.locationId);
  const where: Prisma.StockBalanceWhereInput = {
    tenantId: ctx.tenantId,
    ...(typeof locationFilter === "string"
      ? { locationId: locationFilter }
      : locationFilter.in
        ? { locationId: { in: locationFilter.in } }
        : {}),
    ...(query.search
      ? {
          product: {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { sku: { contains: query.search, mode: "insensitive" } },
            ],
          },
        }
      : {}),
  };

  const rows = await prisma.stockBalance.findMany({
    where,
    orderBy: [{ location: { name: "asc" } }, { product: { name: "asc" } }],
    include: {
      location: { select: { id: true, name: true, code: true } },
      product: {
        select: { id: true, sku: true, name: true, unit: true, isActive: true },
      },
    },
  });

  const mapped = rows
    .map((r) => {
      const qty = Number(r.quantity);
      const min = Number(r.minStock);
      return {
        id: r.id,
        locationId: r.locationId,
        location: r.location,
        productId: r.productId,
        product: r.product,
        quantity: qty,
        minStock: min,
        isLowStock: isLowStock(qty, min),
        averageCost: r.averageCost !== null ? Number(r.averageCost) : null,
        updatedAt: r.updatedAt,
      };
    })
    .filter((r) => (query.lowStockOnly ? r.isLowStock : true));

  const total = mapped.length;
  const start = (query.page - 1) * query.pageSize;
  const items = mapped.slice(start, start + query.pageSize);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function updateMinStock(
  ctx: TenantContext,
  input: z.infer<typeof updateMinStockSchema>
) {
  requireModulePermission(ctx, "canManageInventory");
  requireLocationAccess(ctx, input.locationId);

  const product = await prisma.product.findFirst({
    where: { id: input.productId, tenantId: ctx.tenantId },
    select: { id: true, name: true },
  });
  if (!product) {
    throw notFound("Produk tidak ditemukan.");
  }

  return prisma.$transaction(async (tx) => {
    const warehouseId = await resolveDefaultWarehouse(
      tx,
      ctx.tenantId,
      input.locationId
    );

    const balance = await tx.stockBalance.upsert({
      where: {
        tenantId_locationId_productId: {
          tenantId: ctx.tenantId,
          locationId: input.locationId,
          productId: input.productId,
        },
      },
      create: {
        tenantId: ctx.tenantId,
        locationId: input.locationId,
        warehouseId,
        productId: input.productId,
        quantity: 0,
        minStock: input.minStock,
      },
      update: {
        minStock: input.minStock,
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "MIN_STOCK_UPDATED",
        entityType: "StockBalance",
        entityId: balance.id,
        summary: `Batas minimum stok '${product.name}' diatur menjadi ${input.minStock}.`,
      },
      tx
    );

    return balance;
  });
}

export async function recordManualStockMovement(
  ctx: TenantContext,
  input: z.infer<typeof stockMovementActionSchema>
) {
  requireModulePermission(ctx, "canManageInventory");
  requireLocationAccess(ctx, input.locationId);

  if (input.action === "RECEIVING" && input.supplierId) {
    const supplier = await prisma.supplier.findFirst({
      where: { id: input.supplierId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!supplier) {
      throw validationError("Supplier tidak ditemukan pada perusahaan ini.");
    }
  }

  return prisma.$transaction(async (tx) => {
    let type: StockMovementType;
    let delta: number;
    let auditAction: string;

    if (input.action === "RECEIVING") {
      type = "RECEIVING";
      delta = input.quantity;
      auditAction = "STOCK_RECEIVED";
    } else if (input.action === "ISSUE") {
      type = "ISSUE";
      delta = -input.quantity;
      auditAction = "STOCK_ISSUED";
    } else {
      type = input.direction === "IN" ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT";
      delta = input.direction === "IN" ? input.quantity : -input.quantity;
      auditAction = "STOCK_ADJUSTED";
    }

    const { balance, movement, product } = await applyStockMovement(tx, {
      tenantId: ctx.tenantId,
      locationId: input.locationId,
      productId: input.productId,
      actorId: ctx.userId,
      type,
      quantityDelta: delta,
      unitCost: input.action === "RECEIVING" ? input.unitCost : undefined,
      supplierId:
        input.action === "RECEIVING" ? input.supplierId || null : null,
      reason: input.reason || null,
      referenceType: "MANUAL",
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: auditAction,
        entityType: "StockMovement",
        entityId: movement.id,
        summary: `${type} ${product.name} (${delta > 0 ? `+${delta}` : delta}).`,
        metadata: {
          locationId: input.locationId,
          productId: input.productId,
          type,
          quantityDelta: delta,
          balanceAfter: Number(balance.quantity),
          reason: input.reason || null,
        },
      },
      tx
    );

    return {
      movement: {
        ...movement,
        quantityDelta: Number(movement.quantityDelta),
        balanceAfter: Number(movement.balanceAfter),
      },
      balanceQuantity: Number(balance.quantity),
    };
  });
}

export async function listStockMovements(
  ctx: TenantContext,
  query: z.infer<typeof listMovementsQuerySchema>
) {
  const locationFilter = getLocationFilter(ctx, query.locationId);
  const where: Prisma.StockMovementWhereInput = {
    tenantId: ctx.tenantId,
    ...(typeof locationFilter === "string"
      ? { locationId: locationFilter }
      : locationFilter.in
        ? { locationId: { in: locationFilter.in } }
        : {}),
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.type ? { type: query.type as StockMovementType } : {}),
  };

  const skip = (query.page - 1) * query.pageSize;

  const [items, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
      include: {
        location: { select: { id: true, name: true, code: true } },
        product: { select: { id: true, sku: true, name: true, unit: true } },
        supplier: { select: { id: true, name: true } },
        actor: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return {
    items: items.map((m) => ({
      ...m,
      quantityDelta: Number(m.quantityDelta),
      balanceAfter: Number(m.balanceAfter),
      unitCost: m.unitCost !== null ? Number(m.unitCost) : null,
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

// ─── Multi-Branch Stock Transfers ────────────────────────────────────────────

function requireMultiBranch(ctx: TenantContext) {
  if (!ctx.isMultiBranch) {
    throw forbidden(
      "Transfer stok antar lokasi hanya tersedia untuk perusahaan multi-branch."
    );
  }
}

export async function listTransfers(ctx: TenantContext) {
  requireMultiBranch(ctx);

  const locationCondition =
    ctx.role === "OWNER" || ctx.locationScopeMode === "ALL"
      ? {}
      : {
          OR: [
            { fromLocationId: { in: ctx.allowedLocationIds } },
            { toLocationId: { in: ctx.allowedLocationIds } },
          ],
        };

  const transfers = await prisma.stockTransfer.findMany({
    where: {
      tenantId: ctx.tenantId,
      ...locationCondition,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      fromLocation: { select: { id: true, name: true, code: true } },
      toLocation: { select: { id: true, name: true, code: true } },
      createdBy: { select: { id: true, name: true } },
      items: {
        include: {
          product: { select: { id: true, sku: true, name: true, unit: true } },
        },
      },
    },
  });

  return transfers.map((t) => ({
    ...t,
    items: t.items.map((i) => ({
      ...i,
      quantity: Number(i.quantity),
    })),
  }));
}

export async function createTransfer(
  ctx: TenantContext,
  input: z.infer<typeof createTransferSchema>
) {
  requireMultiBranch(ctx);
  requireModulePermission(ctx, "canManageInventory");
  requireLocationAccess(ctx, input.fromLocationId);

  const [fromLoc, toLoc] = await Promise.all([
    prisma.location.findFirst({
      where: { id: input.fromLocationId, tenantId: ctx.tenantId, isActive: true },
    }),
    prisma.location.findFirst({
      where: { id: input.toLocationId, tenantId: ctx.tenantId, isActive: true },
    }),
  ]);

  if (!fromLoc || !toLoc) {
    throw validationError("Lokasi asal atau tujuan tidak valid / tidak aktif.");
  }

  const transferNumber = `TRF-${Date.now().toString(36).toUpperCase()}`;

  return prisma.$transaction(async (tx) => {
    const productIds = input.items.map((i) => i.productId);
    const validProducts = await tx.product.count({
      where: { tenantId: ctx.tenantId, id: { in: productIds } },
    });
    if (validProducts !== new Set(productIds).size) {
      throw validationError(
        "Satu atau lebih produk tidak ditemukan pada perusahaan ini."
      );
    }

    const transfer = await tx.stockTransfer.create({
      data: {
        tenantId: ctx.tenantId,
        transferNumber,
        fromLocationId: input.fromLocationId,
        toLocationId: input.toLocationId,
        status: "DRAFT",
        notes: input.notes || null,
        createdById: ctx.userId,
        items: {
          create: input.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        },
      },
      include: {
        fromLocation: { select: { id: true, name: true } },
        toLocation: { select: { id: true, name: true } },
        items: true,
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "TRANSFER_CREATED",
        entityType: "StockTransfer",
        entityId: transfer.id,
        summary: `Draft transfer ${transfer.transferNumber} dari ${fromLoc.name} ke ${toLoc.name}.`,
      },
      tx
    );

    return transfer;
  });
}

export async function transitionTransfer(
  ctx: TenantContext,
  transferId: string,
  action: "SEND" | "RECEIVE" | "CANCEL"
) {
  requireMultiBranch(ctx);
  requireModulePermission(ctx, "canManageInventory");

  return prisma.$transaction(async (tx) => {
    const transfer = await tx.stockTransfer.findFirst({
      where: { id: transferId, tenantId: ctx.tenantId },
      include: {
        items: true,
        fromLocation: { select: { name: true } },
        toLocation: { select: { name: true } },
      },
    });
    if (!transfer) {
      throw notFound("Transfer stok tidak ditemukan.");
    }

    if (action === "SEND") {
      requireLocationAccess(ctx, transfer.fromLocationId);
      if (transfer.status !== "DRAFT") {
        throw validationError("Hanya transfer berstatus DRAFT yang dapat dikirim.");
      }

      for (const item of transfer.items) {
        await applyStockMovement(tx, {
          tenantId: ctx.tenantId,
          locationId: transfer.fromLocationId,
          productId: item.productId,
          actorId: ctx.userId,
          type: "TRANSFER_OUT",
          quantityDelta: -Number(item.quantity),
          reason: `Transfer keluar ${transfer.transferNumber} ke ${transfer.toLocation.name}`,
          referenceType: "TRANSFER",
          referenceId: transfer.id,
        });
      }

      const updated = await tx.stockTransfer.update({
        where: { id: transfer.id },
        data: { status: "IN_TRANSIT", sentAt: new Date() },
      });

      await recordAuditLog(
        {
          tenantId: ctx.tenantId,
          actorId: ctx.userId,
          action: "TRANSFER_SENT",
          entityType: "StockTransfer",
          entityId: transfer.id,
          summary: `Transfer ${transfer.transferNumber} dikirim dari ${transfer.fromLocation.name}.`,
        },
        tx
      );
      return updated;
    }

    if (action === "RECEIVE") {
      requireLocationAccess(ctx, transfer.toLocationId);
      if (transfer.status !== "IN_TRANSIT") {
        throw validationError(
          "Hanya transfer berstatus IN_TRANSIT yang dapat diterima."
        );
      }

      for (const item of transfer.items) {
        await applyStockMovement(tx, {
          tenantId: ctx.tenantId,
          locationId: transfer.toLocationId,
          productId: item.productId,
          actorId: ctx.userId,
          type: "TRANSFER_IN",
          quantityDelta: Number(item.quantity),
          reason: `Transfer masuk ${transfer.transferNumber} dari ${transfer.fromLocation.name}`,
          referenceType: "TRANSFER",
          referenceId: transfer.id,
        });
      }

      const updated = await tx.stockTransfer.update({
        where: { id: transfer.id },
        data: { status: "RECEIVED", receivedAt: new Date() },
      });

      await recordAuditLog(
        {
          tenantId: ctx.tenantId,
          actorId: ctx.userId,
          action: "TRANSFER_RECEIVED",
          entityType: "StockTransfer",
          entityId: transfer.id,
          summary: `Transfer ${transfer.transferNumber} diterima di ${transfer.toLocation.name}.`,
        },
        tx
      );
      return updated;
    }

    // CANCEL
    requireLocationAccess(ctx, transfer.fromLocationId);
    if (transfer.status === "RECEIVED" || transfer.status === "CANCELLED") {
      throw validationError(
        "Transfer yang sudah diterima atau dibatalkan tidak dapat dibatalkan lagi."
      );
    }

    if (transfer.status === "IN_TRANSIT") {
      for (const item of transfer.items) {
        await applyStockMovement(tx, {
          tenantId: ctx.tenantId,
          locationId: transfer.fromLocationId,
          productId: item.productId,
          actorId: ctx.userId,
          type: "TRANSFER_REVERSAL",
          quantityDelta: Number(item.quantity),
          reason: `Pembatalan transfer ${transfer.transferNumber}`,
          referenceType: "TRANSFER",
          referenceId: transfer.id,
        });
      }
    }

    const updated = await tx.stockTransfer.update({
      where: { id: transfer.id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "TRANSFER_CANCELLED",
        entityType: "StockTransfer",
        entityId: transfer.id,
        summary: `Transfer ${transfer.transferNumber} dibatalkan (status sebelumnya: ${transfer.status}).`,
      },
      tx
    );

    return updated;
  });
}
