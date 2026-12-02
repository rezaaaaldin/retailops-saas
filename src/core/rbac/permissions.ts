import { forbidden } from "@/core/errors";

export type Role = "OWNER" | "ADMIN" | "STAFF";
export type LocationScopeMode = "ALL" | "RESTRICTED";

export interface ModulePermissions {
  canManageCatalog: boolean;
  canManageInventory: boolean;
  canCreateSale: boolean;
  canVoidSale: boolean;
  canViewReports: boolean;
}

export type ModulePermissionKey = keyof ModulePermissions;

export interface TenantContext {
  userId: string;
  userEmail: string;
  userName: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  timezone: string;
  currency: string;
  isDemo: boolean;
  role: Role;
  isPrimaryOwner: boolean;
  locationScopeMode: LocationScopeMode;
  allowedLocationIds: string[];
  permissions: ModulePermissions;
  activeLocationCount: number;
  isMultiBranch: boolean;
}

export function getDefaultPermissionsForRole(role: Role): ModulePermissions {
  switch (role) {
    case "OWNER":
      return {
        canManageCatalog: true,
        canManageInventory: true,
        canCreateSale: true,
        canVoidSale: true,
        canViewReports: true,
      };
    case "ADMIN":
      return {
        canManageCatalog: true,
        canManageInventory: true,
        canCreateSale: true,
        canVoidSale: true,
        canViewReports: true,
      };
    case "STAFF":
      return {
        canManageCatalog: false,
        canManageInventory: false,
        canCreateSale: true,
        canVoidSale: false,
        canViewReports: false,
      };
  }
}

export function hasModulePermission(
  ctx: TenantContext,
  permission: ModulePermissionKey
): boolean {
  if (ctx.role === "OWNER") return true;
  return Boolean(ctx.permissions[permission]);
}

export function requireModulePermission(
  ctx: TenantContext,
  permission: ModulePermissionKey
): void {
  if (!hasModulePermission(ctx, permission)) {
    throw forbidden(
      `Akses ditolak: Anda tidak memiliki izin '${permission}'.`
    );
  }
}

export function canAccessLocation(
  ctx: TenantContext,
  locationId: string
): boolean {
  if (ctx.role === "OWNER") return true;
  if (ctx.locationScopeMode === "ALL") return true;
  return ctx.allowedLocationIds.includes(locationId);
}

export function requireLocationAccess(
  ctx: TenantContext,
  locationId: string
): void {
  if (!canAccessLocation(ctx, locationId)) {
    throw forbidden("Akses ditolak: Lokasi berada di luar cakupan izin Anda.");
  }
}

export function requireRole(ctx: TenantContext, allowedRoles: Role[]): void {
  if (!allowedRoles.includes(ctx.role)) {
    throw forbidden(
      "Akses ditolak: Role Anda tidak memiliki kewenangan untuk aksi ini."
    );
  }
}

export interface TargetMembershipSnapshot {
  id: string;
  tenantId: string;
  userId: string;
  role: Role;
  isPrimaryOwner: boolean;
}

/**
 * Enforces PRD US-02 & Section 7.2:
 * - Cross-tenant member management is strictly forbidden.
 * - Only OWNER can assign OWNER role or modify another OWNER.
 * - ADMIN cannot delete, disable, or demote the primary Owner.
 * - Primary Owner cannot demote or disable themselves.
 */
export function assertCanManageMember(
  actor: TenantContext,
  target: TargetMembershipSnapshot,
  requestedChange: {
    newRole?: Role;
    disable?: boolean;
  }
): void {
  if (actor.tenantId !== target.tenantId) {
    throw forbidden("Akses ditolak: Pengguna bukan anggota tenant ini.");
  }

  if (actor.role === "STAFF") {
    throw forbidden("Staff tidak memiliki izin mengelola pengguna.");
  }

  if (target.isPrimaryOwner) {
    if (requestedChange.disable) {
      throw forbidden("Owner utama perusahaan tidak dapat dinonaktifkan.");
    }
    if (requestedChange.newRole && requestedChange.newRole !== "OWNER") {
      throw forbidden("Role Owner utama perusahaan tidak dapat diturunkan.");
    }
    if (actor.role !== "OWNER") {
      throw forbidden("Admin tidak dapat mengubah akun Owner utama.");
    }
  }

  if (actor.role === "ADMIN") {
    if (target.role === "OWNER") {
      throw forbidden("Admin tidak dapat mengelola pengguna dengan role Owner.");
    }
    if (requestedChange.newRole === "OWNER") {
      throw forbidden("Admin tidak dapat menetapkan role Owner.");
    }
  }
}
