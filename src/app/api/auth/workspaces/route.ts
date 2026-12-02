import { NextResponse } from "next/server";
import { prisma } from "@/core/db/prisma";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/core/auth/session";
import { forbidden, handleApiError } from "@/core/errors";
import { requireAuthenticatedUser } from "@/core/tenant/context";
import { switchWorkspaceSchema } from "@/modules/company/validators";

export async function GET() {
  try {
    const { user, activeTenantId } = await requireAuthenticatedUser();

    const memberships = await prisma.tenantMembership.findMany({
      where: {
        userId: user.id,
        status: "ACTIVE",
        tenant: { status: "ACTIVE" },
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            currency: true,
            timezone: true,
            isDemo: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      activeTenantId,
      workspaces: memberships.map((m) => ({
        tenantId: m.tenant.id,
        name: m.tenant.name,
        slug: m.tenant.slug,
        currency: m.tenant.currency,
        timezone: m.tenant.timezone,
        isDemo: m.tenant.isDemo,
        role: m.role,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const body = await req.json();
    const input = switchWorkspaceSchema.parse(body);

    const membership = await prisma.tenantMembership.findUnique({
      where: {
        tenantId_userId: {
          tenantId: input.tenantId,
          userId: user.id,
        },
      },
      include: {
        tenant: { select: { id: true, status: true, name: true } },
      },
    });

    if (
      !membership ||
      membership.status !== "ACTIVE" ||
      membership.tenant.status !== "ACTIVE"
    ) {
      throw forbidden("Anda tidak memiliki akses ke workspace tersebut.");
    }

    const token = createSessionToken({
      userId: user.id,
      activeTenantId: membership.tenant.id,
    });

    const res = NextResponse.json({
      activeTenantId: membership.tenant.id,
      tenantName: membership.tenant.name,
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
