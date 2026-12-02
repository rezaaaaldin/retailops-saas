import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { transitionTransfer } from "@/modules/inventory/inventory.service";
import { transferTransitionSchema } from "@/modules/inventory/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = transferTransitionSchema.parse(body);
    const transfer = await transitionTransfer(ctx, id, input.action);
    return NextResponse.json({ transfer });
  } catch (err) {
    return handleApiError(err);
  }
}
