import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  listStockMovements,
  recordManualStockMovement,
} from "@/modules/inventory/inventory.service";
import {
  listMovementsQuerySchema,
  stockMovementActionSchema,
} from "@/modules/inventory/validators";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const { searchParams } = new URL(req.url);
    const query = listMovementsQuerySchema.parse({
      locationId: searchParams.get("locationId") ?? undefined,
      productId: searchParams.get("productId") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });
    const result = await listStockMovements(ctx, query);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = stockMovementActionSchema.parse(body);
    const result = await recordManualStockMovement(ctx, input);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
