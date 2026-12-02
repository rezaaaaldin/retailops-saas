import { prisma } from "@/core/db/prisma";
import { hashPassword } from "@/core/auth/password";
import { recordAuditLog } from "@/core/audit/audit.service";
import {
  conflict,
  forbidden,
  notFound,
  validationError,
} from "@/core/errors";
import {
  assertCanManageMember,
  getDefaultPermissionsForRole,
  requireRole,
  type Role,
  type TenantContext,
} from "@/core/rbac/permissions";
import type { z } from "zod";
import type {
  createLocationSchema,
  inviteMemberSchema,
  registerWorkspaceSchema,
  updateCompanyProfileSchema,
  updateLocationSchema,
  updateMemberSchema,
} from "./validators";

function slugifyCompanyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "workspace"}-${suffix}`;
}

async function assertLocationsBelongToTenant(
  tenantId: string,
  locationIds: string[]
) {
  if (locationIds.length === 0) return;
  const uniqueIds = Array.from(new Set(locationIds));
  const count = await prisma.location.count({
    where: {
      tenantId,
      id: { in: uniqueIds },
    },
  });
  if (count !== uniqueIds.length) {
    throw validationError(
      "Satu atau lebih lokasi yang dipilih tidak ditemukan pada perusahaan ini."
    );
  }
}

export async function registerWorkspace(
  input: z.infer<typeof registerWorkspaceSchema>
) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existingUser) {
    throw conflict("Email sudah terdaftar. Silakan login.");
  }

  const passwordHash = await hashPassword(input.password);
  const slug = slugifyCompanyName(input.companyName);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        name: input.ownerName,
        passwordHash,
      },
    });

    const tenant = await tx.tenant.create({
      data: {
        name: input.companyName,
        slug,
        timezone: input.timezone,
        currency: input.currency,
      },
    });

    const primaryLocation = await tx.location.create({
      data: {
        tenantId: tenant.id,
        name: "Lokasi Utama",
        code: "MAIN",
        isPrimary: true,
        isActive: true,
      },
    });

    await tx.warehouse.create({
      data: {
        tenantId: tenant.id,
        locationId: primaryLocation.id,
        name: "Gudang Utama",
        isDefault: true,
        isActive: true,
      },
    });

    const ownerPerms = getDefaultPermissionsForRole("OWNER");
    await tx.tenantMembership.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        role: "OWNER",
        isPrimaryOwner: true,
        status: "ACTIVE",
        locationScopeMode: "ALL",
        ...ownerPerms,
      },
    });

    await recordAuditLog(
      {
        tenantId: tenant.id,
        actorId: user.id,
        action: "WORKSPACE_CREATED",
        entityType: "Tenant",
        entityId: tenant.id,
        summary: `Workspace '${tenant.name}' dibuat bersama lokasi utama.`,
      },
      tx
    );

    return { user, tenant, primaryLocation };
  });

  return result;
}

export async function getCompanyProfile(ctx: TenantContext) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: ctx.tenantId },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      timezone: true,
      currency: true,
      allowNegativeStock: true,
      isDemo: true,
      status: true,
      createdAt: true,
    },
  });

  if (!tenant) throw notFound("Perusahaan tidak ditemukan.");
  return tenant;
}

export async function updateCompanyProfile(
  ctx: TenantContext,
  input: z.infer<typeof updateCompanyProfileSchema>
) {
  requireRole(ctx, ["OWNER"]);

  const updated = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.update({
      where: { id: ctx.tenantId },
      data: {
        name: input.name,
        logoUrl: input.logoUrl || null,
        timezone: input.timezone,
        currency: input.currency,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        timezone: true,
        currency: true,
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "COMPANY_PROFILE_UPDATED",
        entityType: "Tenant",
        entityId: ctx.tenantId,
        summary: `Profil perusahaan '${tenant.name}' diperbarui.`,
        metadata: {
          timezone: tenant.timezone,
          currency: tenant.currency,
        },
      },
      tx
    );

    return tenant;
  });

  return updated;
}

export async function listLocations(ctx: TenantContext) {
  const where =
    ctx.role === "OWNER" || ctx.locationScopeMode === "ALL"
      ? { tenantId: ctx.tenantId }
      : { tenantId: ctx.tenantId, id: { in: ctx.allowedLocationIds } };

  return prisma.location.findMany({
    where,
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      code: true,
      address: true,
      phone: true,
      isPrimary: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export async function createLocation(
  ctx: TenantContext,
  input: z.infer<typeof createLocationSchema>
) {
  requireRole(ctx, ["OWNER", "ADMIN"]);
  if (ctx.role === "ADMIN" && ctx.locationScopeMode !== "ALL") {
    throw forbidden(
      "Hanya Owner atau Admin dengan cakupan seluruh lokasi yang dapat menambah lokasi baru."
    );
  }

  const existing = await prisma.location.findUnique({
    where: {
      tenantId_code: {
        tenantId: ctx.tenantId,
        code: input.code,
      },
    },
  });
  if (existing) {
    throw conflict(`Kode lokasi '${input.code}' sudah digunakan.`);
  }

  return prisma.$transaction(async (tx) => {
    const location = await tx.location.create({
      data: {
        tenantId: ctx.tenantId,
        name: input.name,
        code: input.code,
        address: input.address || null,
        phone: input.phone || null,
        isPrimary: false,
        isActive: true,
      },
    });

    // Decision #4: 1:1 Main Warehouse created automatically per Location
    await tx.warehouse.create({
      data: {
        tenantId: ctx.tenantId,
        locationId: location.id,
        name: `Gudang ${location.name}`,
        isDefault: true,
        isActive: true,
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "LOCATION_CREATED",
        entityType: "Location",
        entityId: location.id,
        summary: `Lokasi '${location.name}' (${location.code}) ditambahkan.`,
      },
      tx
    );

    return location;
  });
}

export async function updateLocation(
  ctx: TenantContext,
  locationId: string,
  input: z.infer<typeof updateLocationSchema>
) {
  requireRole(ctx, ["OWNER", "ADMIN"]);
  if (ctx.role === "ADMIN" && ctx.locationScopeMode !== "ALL") {
    throw forbidden("Anda tidak memiliki izin mengubah konfigurasi lokasi.");
  }

  const location = await prisma.location.findFirst({
    where: { id: locationId, tenantId: ctx.tenantId },
  });
  if (!location) {
    throw notFound("Lokasi tidak ditemukan.");
  }

  if (input.isActive === false && location.isActive) {
    const activeCount = await prisma.location.count({
      where: { tenantId: ctx.tenantId, isActive: true },
    });
    if (activeCount <= 1) {
      throw validationError(
        "Perusahaan wajib memiliki minimal satu lokasi operasional yang aktif."
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.location.update({
      where: { id: location.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.address !== undefined
          ? { address: input.address || null }
          : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "LOCATION_UPDATED",
        entityType: "Location",
        entityId: updated.id,
        summary: `Lokasi '${updated.name}' diperbarui.`,
        metadata: { isActive: updated.isActive },
      },
      tx
    );

    return updated;
  });
}

export async function listMembers(ctx: TenantContext) {
  requireRole(ctx, ["OWNER", "ADMIN"]);

  return prisma.tenantMembership.findMany({
    where: { tenantId: ctx.tenantId },
    orderBy: [{ isPrimaryOwner: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      role: true,
      isPrimaryOwner: true,
      status: true,
      locationScopeMode: true,
      canManageCatalog: true,
      canManageInventory: true,
      canCreateSale: true,
      canVoidSale: true,
      canViewReports: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      locationAccess: {
        select: {
          locationId: true,
          location: {
            select: { id: true, name: true, code: true },
          },
        },
      },
    },
  });
}

export async function inviteMember(
  ctx: TenantContext,
  input: z.infer<typeof inviteMemberSchema>
) {
  requireRole(ctx, ["OWNER", "ADMIN"]);

  if (ctx.role === "ADMIN" && input.role === "OWNER") {
    throw forbidden("Admin tidak dapat menambahkan pengguna dengan role Owner.");
  }

  await assertLocationsBelongToTenant(ctx.tenantId, input.allowedLocationIds);

  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!existingUser && !input.password) {
    throw validationError(
      "Password awal wajib diisi untuk pengguna baru yang belum memiliki akun."
    );
  }

  if (existingUser) {
    const existingMembership = await prisma.tenantMembership.findUnique({
      where: {
        tenantId_userId: {
          tenantId: ctx.tenantId,
          userId: existingUser.id,
        },
      },
    });
    if (existingMembership) {
      throw conflict("Pengguna sudah menjadi anggota perusahaan ini.");
    }
  }

  const defaults = getDefaultPermissionsForRole(input.role as Role);
  const perms = {
    canManageCatalog:
      input.permissions?.canManageCatalog ?? defaults.canManageCatalog,
    canManageInventory:
      input.permissions?.canManageInventory ?? defaults.canManageInventory,
    canCreateSale: input.permissions?.canCreateSale ?? defaults.canCreateSale,
    canVoidSale: input.permissions?.canVoidSale ?? defaults.canVoidSale,
    canViewReports:
      input.permissions?.canViewReports ?? defaults.canViewReports,
  };

  const scopeMode =
    input.role === "OWNER" ? "ALL" : input.locationScopeMode;

  const passwordHash =
    !existingUser && input.password
      ? await hashPassword(input.password)
      : undefined;

  return prisma.$transaction(async (tx) => {
    const user =
      existingUser ??
      (await tx.user.create({
        data: {
          email: input.email,
          name: input.name,
          passwordHash: passwordHash!,
        },
      }));

    const membership = await tx.tenantMembership.create({
      data: {
        tenantId: ctx.tenantId,
        userId: user.id,
        role: input.role,
        isPrimaryOwner: false,
        status: "ACTIVE",
        locationScopeMode: scopeMode,
        ...perms,
        locationAccess:
          scopeMode === "RESTRICTED" && input.allowedLocationIds.length > 0
            ? {
                create: Array.from(new Set(input.allowedLocationIds)).map(
                  (locationId) => ({ locationId })
                ),
              }
            : undefined,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        locationAccess: { select: { locationId: true } },
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "MEMBER_ADDED",
        entityType: "TenantMembership",
        entityId: membership.id,
        summary: `${user.email} ditambahkan sebagai ${membership.role}.`,
        metadata: {
          role: membership.role,
          locationScopeMode: membership.locationScopeMode,
        },
      },
      tx
    );

    return membership;
  });
}

export async function updateMember(
  ctx: TenantContext,
  membershipId: string,
  input: z.infer<typeof updateMemberSchema>
) {
  requireRole(ctx, ["OWNER", "ADMIN"]);

  const target = await prisma.tenantMembership.findFirst({
    where: { id: membershipId, tenantId: ctx.tenantId },
    include: { user: { select: { email: true } } },
  });

  if (!target) {
    throw notFound("Keanggotaan pengguna tidak ditemukan.");
  }

  assertCanManageMember(ctx, target, {
    newRole: input.role,
    disable: input.status === "DISABLED",
  });

  if (input.allowedLocationIds) {
    await assertLocationsBelongToTenant(ctx.tenantId, input.allowedLocationIds);
  }

  const nextRole = (input.role ?? target.role) as Role;
  const nextScopeMode =
    nextRole === "OWNER"
      ? "ALL"
      : (input.locationScopeMode ?? target.locationScopeMode);

  return prisma.$transaction(async (tx) => {
    if (nextScopeMode === "ALL") {
      await tx.memberLocationAccess.deleteMany({
        where: { membershipId: target.id },
      });
    } else if (input.allowedLocationIds !== undefined) {
      await tx.memberLocationAccess.deleteMany({
        where: { membershipId: target.id },
      });
      if (input.allowedLocationIds.length > 0) {
        await tx.memberLocationAccess.createMany({
          data: Array.from(new Set(input.allowedLocationIds)).map(
            (locationId) => ({
              membershipId: target.id,
              locationId,
            })
          ),
        });
      }
    }

    const updated = await tx.tenantMembership.update({
      where: { id: target.id },
      data: {
        role: nextRole,
        status: input.status ?? target.status,
        locationScopeMode: nextScopeMode,
        ...(input.permissions?.canManageCatalog !== undefined
          ? { canManageCatalog: input.permissions.canManageCatalog }
          : {}),
        ...(input.permissions?.canManageInventory !== undefined
          ? { canManageInventory: input.permissions.canManageInventory }
          : {}),
        ...(input.permissions?.canCreateSale !== undefined
          ? { canCreateSale: input.permissions.canCreateSale }
          : {}),
        ...(input.permissions?.canVoidSale !== undefined
          ? { canVoidSale: input.permissions.canVoidSale }
          : {}),
        ...(input.permissions?.canViewReports !== undefined
          ? { canViewReports: input.permissions.canViewReports }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        locationAccess: { select: { locationId: true } },
      },
    });

    await recordAuditLog(
      {
        tenantId: ctx.tenantId,
        actorId: ctx.userId,
        action: "MEMBER_UPDATED",
        entityType: "TenantMembership",
        entityId: updated.id,
        summary: `Akses ${target.user.email} diperbarui (role: ${updated.role}, status: ${updated.status}).`,
        metadata: {
          previousRole: target.role,
          newRole: updated.role,
          status: updated.status,
          locationScopeMode: updated.locationScopeMode,
        },
      },
      tx
    );

    return updated;
  });
}

export async function listAuditLogs(ctx: TenantContext) {
  requireRole(ctx, ["OWNER"]);

  return prisma.auditLog.findMany({
    where: { tenantId: ctx.tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      summary: true,
      metadata: true,
      createdAt: true,
      actor: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}
