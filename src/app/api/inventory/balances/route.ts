import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  listStockBalances,
  updateMinStock,
} from "@/modules/inventory/inventory.service";
import {
  listStockQuerySchema,
  updateMinStockSchema,
} from "@/modules/inventory/validators";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const { searchParams } = new URL(req.url);
    const query = listStockQuerySchema.parse({
      locationId: searchParams.get("locationId") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      lowStockOnly: searchParams.get("lowStockOnly") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });
    const result = await listStockBalances(ctx, query);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = updateMinStockSchema.parse(body);
    const balance = await updateMinStock(ctx, input);
    return NextResponse.json({ balance });
  } catch (err) {
    return handleApiError(err);
  }
}
