import { prisma } from "@/core/db/prisma";
import { recordAuditLog } from "@/core/audit/audit.service";
import { conflict, notFound, validationError } from "@/core/errors";
import {
  requireModulePermission,
  type TenantContext,
} from "@/core/rbac/permissions";
import type { z } from "zod";
import type {
  createCategorySchema,
  createProductSchema,
  createSupplierSchema,
  listProductsQuerySchema,
  listSuppliersQuerySchema,
  updateCategorySchema,
  updateProductSchema,
  updateSupplierSchema,
} from "./validators";

// ─── Categories ──────────────────────────────────────────────────────────────

export async function listCategories(ctx: TenantContext) {
  return prisma.category.findMany({
    where: { tenantId: ctx.tenantId },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
      createdAt: true,
      _count: { select: { products: true } },
    },
  });
}

export async function createCategory(
  ctx: TenantContext,
  input: z.infer<typeof createCategorySchema>
) {
  requireModulePermission(ctx, "canManageCatalog");

  const existing = await prisma.category.findFirst({
    where: {
      tenantId: ctx.tenantId,
      name: { equals: input.name, mode: "insensitive" },
    },
  });
  if (existing) {
    throw conflict(`Kategori '${input.name}' sudah ada.`);
  }

  return prisma.$transaction(async (tx) => {
    const category = await tx.category.create({
      data: {
        tenantId: ctx.tenantId,
        name: input.name,
        description: input.description || null,
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "CATEGORY_CREATED",
        entityType: "Category",
        entityId: category.id,
        summary: `Kategori '${category.name}' dibuat.`,
      },
      tx
    );

    return category;
  });
}

export async function updateCategory(
  ctx: TenantContext,
  categoryId: string,
  input: z.infer<typeof updateCategorySchema>
) {
  requireModulePermission(ctx, "canManageCatalog");

  const existing = await prisma.category.findFirst({
    where: { id: categoryId, tenantId: ctx.tenantId },
  });
  if (!existing) {
    throw notFound("Kategori tidak ditemukan.");
  }

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await prisma.category.findFirst({
      where: {
        tenantId: ctx.tenantId,
        name: { equals: input.name, mode: "insensitive" },
        id: { not: existing.id },
      },
    });
    if (duplicate) {
      throw conflict(`Kategori '${input.name}' sudah ada.`);
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.category.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description || null }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "CATEGORY_UPDATED",
        entityType: "Category",
        entityId: updated.id,
        summary: `Kategori '${updated.name}' diperbarui.`,
        metadata: { isActive: updated.isActive },
      },
      tx
    );

    return updated;
  });
}

// ─── Products ────────────────────────────────────────────────────────────────

async function assertCategoryBelongsToTenant(
  tenantId: string,
  categoryId: string | null | undefined
) {
  if (!categoryId) return;
  const cat = await prisma.category.findFirst({
    where: { id: categoryId, tenantId },
    select: { id: true },
  });
  if (!cat) {
    throw validationError("Kategori tidak ditemukan pada perusahaan ini.");
  }
}

export async function listProducts(
  ctx: TenantContext,
  query: z.infer<typeof listProductsQuerySchema>
) {
  const where = {
    tenantId: ctx.tenantId,
    ...(query.status === "active"
      ? { isActive: true }
      : query.status === "inactive"
        ? { isActive: false }
        : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" as const } },
            { sku: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      skip,
      take: query.pageSize,
      select: {
        id: true,
        sku: true,
        name: true,
        description: true,
        unit: true,
        sellingPrice: true,
        isActive: true,
        categoryId: true,
        category: { select: { id: true, name: true } },
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: items.map((p) => ({
      ...p,
      sellingPrice: p.sellingPrice.toString(),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function createProduct(
  ctx: TenantContext,
  input: z.infer<typeof createProductSchema>
) {
  requireModulePermission(ctx, "canManageCatalog");

  const categoryId = input.categoryId || null;
  await assertCategoryBelongsToTenant(ctx.tenantId, categoryId);

  const duplicateSku = await prisma.product.findUnique({
    where: {
      tenantId_sku: {
        tenantId: ctx.tenantId,
        sku: input.sku,
      },
    },
  });
  if (duplicateSku) {
    throw conflict(`SKU '${input.sku}' sudah digunakan di perusahaan ini.`);
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        tenantId: ctx.tenantId,
        categoryId,
        sku: input.sku,
        name: input.name,
        description: input.description || null,
        unit: input.unit,
        sellingPrice: input.sellingPrice,
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "PRODUCT_CREATED",
        entityType: "Product",
        entityId: product.id,
        summary: `Produk '${product.name}' (${product.sku}) ditambahkan.`,
        metadata: {
          sku: product.sku,
          sellingPrice: product.sellingPrice.toString(),
        },
      },
      tx
    );

    return {
      ...product,
      sellingPrice: product.sellingPrice.toString(),
    };
  });
}

export async function updateProduct(
  ctx: TenantContext,
  productId: string,
  input: z.infer<typeof updateProductSchema>
) {
  requireModulePermission(ctx, "canManageCatalog");

  const existing = await prisma.product.findFirst({
    where: { id: productId, tenantId: ctx.tenantId },
  });
  if (!existing) {
    throw notFound("Produk tidak ditemukan.");
  }

  if (input.categoryId !== undefined) {
    await assertCategoryBelongsToTenant(ctx.tenantId, input.categoryId);
  }

  if (input.sku && input.sku !== existing.sku) {
    const duplicate = await prisma.product.findUnique({
      where: {
        tenantId_sku: {
          tenantId: ctx.tenantId,
          sku: input.sku,
        },
      },
    });
    if (duplicate) {
      throw conflict(`SKU '${input.sku}' sudah digunakan di perusahaan ini.`);
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id: existing.id },
      data: {
        ...(input.sku !== undefined ? { sku: input.sku } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.categoryId !== undefined
          ? { categoryId: input.categoryId || null }
          : {}),
        ...(input.description !== undefined
          ? { description: input.description || null }
          : {}),
        ...(input.unit !== undefined ? { unit: input.unit } : {}),
        ...(input.sellingPrice !== undefined
          ? { sellingPrice: input.sellingPrice }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "PRODUCT_UPDATED",
        entityType: "Product",
        entityId: updated.id,
        summary: `Produk '${updated.name}' (${updated.sku}) diperbarui.`,
        metadata: {
          sellingPrice: updated.sellingPrice.toString(),
          isActive: updated.isActive,
        },
      },
      tx
    );

    return {
      ...updated,
      sellingPrice: updated.sellingPrice.toString(),
    };
  });
}

// ─── Suppliers ───────────────────────────────────────────────────────────────

export async function listSuppliers(
  ctx: TenantContext,
  query: z.infer<typeof listSuppliersQuerySchema>
) {
  const where = {
    tenantId: ctx.tenantId,
    ...(query.status === "active"
      ? { isActive: true }
      : query.status === "inactive"
        ? { isActive: false }
        : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" as const } },
            {
              contactName: {
                contains: query.search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;

  const [items, total] = await Promise.all([
    prisma.supplier.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      skip,
      take: query.pageSize,
    }),
    prisma.supplier.count({ where }),
  ]);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function createSupplier(
  ctx: TenantContext,
  input: z.infer<typeof createSupplierSchema>
) {
  requireModulePermission(ctx, "canManageCatalog");

  return prisma.$transaction(async (tx) => {
    const supplier = await tx.supplier.create({
      data: {
        tenantId: ctx.tenantId,
        name: input.name,
        contactName: input.contactName || null,
        phone: input.phone || null,
        email: input.email || null,
        address: input.address || null,
        notes: input.notes || null,
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "SUPPLIER_CREATED",
        entityType: "Supplier",
        entityId: supplier.id,
        summary: `Supplier '${supplier.name}' ditambahkan.`,
      },
      tx
    );

    return supplier;
  });
}

export async function updateSupplier(
  ctx: TenantContext,
  supplierId: string,
  input: z.infer<typeof updateSupplierSchema>
) {
  requireModulePermission(ctx, "canManageCatalog");

  const existing = await prisma.supplier.findFirst({
    where: { id: supplierId, tenantId: ctx.tenantId },
  });
  if (!existing) {
    throw notFound("Supplier tidak ditemukan.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.supplier.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.contactName !== undefined
          ? { contactName: input.contactName || null }
          : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.email !== undefined ? { email: input.email || null } : {}),
        ...(input.address !== undefined
          ? { address: input.address || null }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes || null } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "SUPPLIER_UPDATED",
        entityType: "Supplier",
        entityId: updated.id,
        summary: `Supplier '${updated.name}' diperbarui.`,
        metadata: { isActive: updated.isActive },
      },
      tx
    );

    return updated;
  });
}
