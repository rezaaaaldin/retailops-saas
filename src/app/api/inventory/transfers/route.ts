import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  createTransfer,
  listTransfers,
} from "@/modules/inventory/inventory.service";
import { createTransferSchema } from "@/modules/inventory/validators";

export async function GET() {
  try {
    const ctx = await requireTenantContext();
    const transfers = await listTransfers(ctx);
    return NextResponse.json({ transfers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = createTransferSchema.parse(body);
    const transfer = await createTransfer(ctx, input);
    return NextResponse.json({ transfer }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
