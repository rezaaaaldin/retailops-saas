import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { listAuditLogs } from "@/modules/company/company.service";

export async function GET() {
  try {
    const ctx = await requireTenantContext();
    const logs = await listAuditLogs(ctx);
    return NextResponse.json({ logs });
  } catch (err) {
    return handleApiError(err);
  }
}
