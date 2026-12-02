import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  createSupplier,
  listSuppliers,
} from "@/modules/catalog/catalog.service";
import {
  createSupplierSchema,
  listSuppliersQuerySchema,
} from "@/modules/catalog/validators";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const { searchParams } = new URL(req.url);
    const query = listSuppliersQuerySchema.parse({
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });
    const result = await listSuppliers(ctx, query);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = createSupplierSchema.parse(body);
    const supplier = await createSupplier(ctx, input);
    return NextResponse.json({ supplier }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
