import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { updateCategory } from "@/modules/catalog/catalog.service";
import { updateCategorySchema } from "@/modules/catalog/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = updateCategorySchema.parse(body);
    const category = await updateCategory(ctx, id, input);
    return NextResponse.json({ category });
  } catch (err) {
    return handleApiError(err);
  }
}
