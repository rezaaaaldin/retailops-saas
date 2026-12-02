import { describe, expect, it } from "vitest";
import {
  assertCanManageMember,
  canAccessLocation,
  getDefaultPermissionsForRole,
  hasModulePermission,
  requireLocationAccess,
  requireModulePermission,
  type TenantContext,
} from "@/core/rbac/permissions";

function makeContext(overrides: Partial<TenantContext> = {}): TenantContext {
  return {
    userId: "user_1",
    userEmail: "user@example.com",
    userName: "User Satu",
    tenantId: "tenant_a",
    tenantName: "Nusantara Mart",
    tenantSlug: "nusantara-mart",
    timezone: "Asia/Jakarta",
    currency: "IDR",
    isDemo: false,
    role: "STAFF",
    isPrimaryOwner: false,
    locationScopeMode: "RESTRICTED",
    allowedLocationIds: ["loc_1"],
    permissions: getDefaultPermissionsForRole("STAFF"),
    activeLocationCount: 2,
    isMultiBranch: true,
    ...overrides,
  };
}

describe("RBAC, Location Scope, and Tenant Isolation", () => {
  it("enforces module permissions fail-closed for Staff and full access for Owner", () => {
    const staff = makeContext({ role: "STAFF" });
    expect(hasModulePermission(staff, "canCreateSale")).toBe(true);
    expect(hasModulePermission(staff, "canManageInventory")).toBe(false);
    expect(() => requireModulePermission(staff, "canViewReports")).toThrow(
      /Akses ditolak/
    );

    const owner = makeContext({
      role: "OWNER",
      permissions: getDefaultPermissionsForRole("STAFF"),
    });
    expect(hasModulePermission(owner, "canManageCatalog")).toBe(true);
    expect(hasModulePermission(owner, "canViewReports")).toBe(true);
  });

  it("enforces location scope for restricted members", () => {
    const staff = makeContext({
      role: "STAFF",
      locationScopeMode: "RESTRICTED",
      allowedLocationIds: ["loc_1"],
    });

    expect(canAccessLocation(staff, "loc_1")).toBe(true);
    expect(canAccessLocation(staff, "loc_2")).toBe(false);
    expect(() => requireLocationAccess(staff, "loc_other_tenant")).toThrow(
      /Lokasi berada di luar cakupan/
    );

    const allScopeAdmin = makeContext({
      role: "ADMIN",
      locationScopeMode: "ALL",
      allowedLocationIds: [],
    });
    expect(canAccessLocation(allScopeAdmin, "loc_2")).toBe(true);
  });

  it("prevents Admin from modifying primary Owner or assigning Owner role", () => {
    const admin = makeContext({ role: "ADMIN", locationScopeMode: "ALL" });

    expect(() =>
      assertCanManageMember(
        admin,
        {
          id: "m_owner",
          tenantId: "tenant_a",
          userId: "u_owner",
          role: "OWNER",
          isPrimaryOwner: true,
        },
        { disable: true }
      )
    ).toThrow(/Owner utama/);

    expect(() =>
      assertCanManageMember(
        admin,
        {
          id: "m_staff",
          tenantId: "tenant_a",
          userId: "u_staff",
          role: "STAFF",
          isPrimaryOwner: false,
        },
        { newRole: "OWNER" }
      )
    ).toThrow(/menetapkan role Owner/);
  });

  it("blocks cross-tenant member management", () => {
    const ownerTenantA = makeContext({
      role: "OWNER",
      tenantId: "tenant_a",
      isPrimaryOwner: true,
    });

    expect(() =>
      assertCanManageMember(
        ownerTenantA,
        {
          id: "m_other",
          tenantId: "tenant_b",
          userId: "u_other",
          role: "STAFF",
          isPrimaryOwner: false,
        },
        { newRole: "ADMIN" }
      )
    ).toThrow(/bukan anggota tenant ini/);
  });
});
