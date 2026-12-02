import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { updateProduct } from "@/modules/catalog/catalog.service";
import { updateProductSchema } from "@/modules/catalog/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = updateProductSchema.parse(body);
    const product = await updateProduct(ctx, id, input);
    return NextResponse.json({ product });
  } catch (err) {
    return handleApiError(err);
  }
}
