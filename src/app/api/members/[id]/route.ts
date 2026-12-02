import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { updateMember } from "@/modules/company/company.service";
import { updateMemberSchema } from "@/modules/company/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = updateMemberSchema.parse(body);
    const member = await updateMember(ctx, id, input);
    return NextResponse.json({ member });
  } catch (err) {
    return handleApiError(err);
  }
}
