import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { getInventoryAnalytics } from "@/modules/analytics/analytics.service";
import { analyticsFilterSchema } from "@/modules/analytics/validators";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const { searchParams } = new URL(req.url);
    const filter = analyticsFilterSchema.parse({
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
      locationId: searchParams.get("locationId") ?? undefined,
      granularity: searchParams.get("granularity") ?? undefined,
    });
    const report = await getInventoryAnalytics(ctx, filter);
    return NextResponse.json(report);
  } catch (err) {
    return handleApiError(err);
  }
}
