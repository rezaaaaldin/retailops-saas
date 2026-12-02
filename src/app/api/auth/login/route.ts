import { NextResponse } from "next/server";
import { prisma } from "@/core/db/prisma";
import { verifyPassword } from "@/core/auth/password";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/core/auth/session";
import { handleApiError, unauthorized } from "@/core/errors";
import { loginSchema } from "@/modules/company/validators";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: {
        memberships: {
          where: {
            status: "ACTIVE",
            tenant: { status: "ACTIVE" },
          },
          include: {
            tenant: {
              select: { id: true, name: true, slug: true, isDemo: true },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw unauthorized("Email atau password salah.");
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw unauthorized("Email atau password salah.");
    }

    const workspaces = user.memberships.map((m) => ({
      tenantId: m.tenant.id,
      name: m.tenant.name,
      slug: m.tenant.slug,
      role: m.role,
      isDemo: m.tenant.isDemo,
    }));

    const activeTenantId =
      workspaces.length === 1 ? workspaces[0].tenantId : null;

    const token = createSessionToken({
      userId: user.id,
      activeTenantId,
    });

    const res = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
      activeTenantId,
      workspaces,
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
