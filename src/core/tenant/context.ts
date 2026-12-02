import { cookies } from "next/headers";
import { prisma } from "@/core/db/prisma";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/core/auth/session";
import { forbidden, unauthorized } from "@/core/errors";
import type { TenantContext } from "@/core/rbac/permissions";

export async function getAuthenticatedSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const payload = verifySessionToken(raw);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true, isActive: true },
  });

  if (!user || !user.isActive) return null;

  return {
    user,
    activeTenantId: payload.activeTenantId,
  };
}

export async function requireAuthenticatedUser() {
  const session = await getAuthenticatedSession();
  if (!session) {
    throw unauthorized("Sesi tidak valid atau telah berakhir.");
  }
  return session;
}

export async function requireTenantContext(): Promise<TenantContext> {
  const { user, activeTenantId } = await requireAuthenticatedUser();
  if (!activeTenantId) {
    throw forbidden("Silakan pilih workspace perusahaan terlebih dahulu.");
  }

  const membership = await prisma.tenantMembership.findUnique({
    where: {
      tenantId_userId: {
        tenantId: activeTenantId,
        userId: user.id,
      },
    },
    include: {
      tenant: {
        select: {
          id: true,
          name: true,
          slug: true,
          timezone: true,
          currency: true,
          isDemo: true,
          status: true,
        },
      },
      locationAccess: {
        select: { locationId: true },
      },
    },
  });

  if (
    !membership ||
    membership.status !== "ACTIVE" ||
    membership.tenant.status !== "ACTIVE"
  ) {
    throw forbidden(
      "Akses ditolak: Anda tidak memiliki keanggotaan aktif pada perusahaan ini."
    );
  }

  const activeLocationCount = await prisma.location.count({
    where: { tenantId: membership.tenant.id, isActive: true },
  });

  return {
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    tenantId: membership.tenant.id,
    tenantName: membership.tenant.name,
    tenantSlug: membership.tenant.slug,
    timezone: membership.tenant.timezone,
    currency: membership.tenant.currency,
    isDemo: membership.tenant.isDemo,
    role: membership.role,
    isPrimaryOwner: membership.isPrimaryOwner,
    locationScopeMode: membership.locationScopeMode,
    allowedLocationIds: membership.locationAccess.map((l) => l.locationId),
    permissions: {
      canManageCatalog: membership.canManageCatalog,
      canManageInventory: membership.canManageInventory,
      canCreateSale: membership.canCreateSale,
      canVoidSale: membership.canVoidSale,
      canViewReports: membership.canViewReports,
    },
    activeLocationCount,
    isMultiBranch: activeLocationCount > 1,
  };
}
