import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/core/auth/session";
import { registerWorkspaceSchema } from "@/modules/company/validators";
import { registerWorkspace } from "@/modules/company/company.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = registerWorkspaceSchema.parse(body);
    const { user, tenant } = await registerWorkspace(input);

    const token = createSessionToken({
      userId: user.id,
      activeTenantId: tenant.id,
    });

    const res = NextResponse.json(
      {
        user: { id: user.id, name: user.name, email: user.email },
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      },
      { status: 201 }
    );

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
