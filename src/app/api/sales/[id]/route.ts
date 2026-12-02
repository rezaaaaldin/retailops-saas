import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { getSaleDetail, voidSale } from "@/modules/sales/sales.service";
import { voidSaleSchema } from "@/modules/sales/validators";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const sale = await getSaleDetail(ctx, id);
    return NextResponse.json({ sale });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireTenantContext();
    const { id } = await context.params;
    const body = await req.json();
    const input = voidSaleSchema.parse(body);
    const sale = await voidSale(ctx, id, input);
    return NextResponse.json({ sale });
  } catch (err) {
    return handleApiError(err);
  }
}
