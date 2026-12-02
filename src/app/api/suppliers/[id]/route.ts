import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { updateSupplier } from "@/modules/catalog/catalog.service";
import { updateSupplierSchema } from "@/modules/catalog/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = updateSupplierSchema.parse(body);
    const supplier = await updateSupplier(ctx, id, input);
    return NextResponse.json({ supplier });
  } catch (err) {
    return handleApiError(err);
  }
}
