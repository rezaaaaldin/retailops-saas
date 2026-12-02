import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { createSale, listSales } from "@/modules/sales/sales.service";
import {
  createSaleSchema,
  listSalesQuerySchema,
} from "@/modules/sales/validators";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const { searchParams } = new URL(req.url);
    const query = listSalesQuerySchema.parse({
      locationId: searchParams.get("locationId") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });
    const result = await listSales(ctx, query);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = createSaleSchema.parse(body);
    const result = await createSale(ctx, input);
    return NextResponse.json(result, {
      status: result.idempotentReplay ? 200 : 201,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
