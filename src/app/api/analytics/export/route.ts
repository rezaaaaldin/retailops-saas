import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  exportInventoryCsv,
  exportSalesCsv,
} from "@/modules/analytics/analytics.service";
import { exportQuerySchema } from "@/modules/analytics/validators";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const { searchParams } = new URL(req.url);
    const query = exportQuerySchema.parse({
      type: searchParams.get("type") ?? undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
      locationId: searchParams.get("locationId") ?? undefined,
      granularity: searchParams.get("granularity") ?? undefined,
    });

    const csv =
      query.type === "inventory"
        ? await exportInventoryCsv(ctx, query)
        : await exportSalesCsv(ctx, query);

    const filename = `retailops-${query.type}-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
