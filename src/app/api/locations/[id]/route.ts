import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { updateLocation } from "@/modules/company/company.service";
import { updateLocationSchema } from "@/modules/company/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = updateLocationSchema.parse(body);
    const location = await updateLocation(ctx, id, input);
    return NextResponse.json({ location });
  } catch (err) {
    return handleApiError(err);
  }
}
