import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  createCategory,
  listCategories,
} from "@/modules/catalog/catalog.service";
import { createCategorySchema } from "@/modules/catalog/validators";

export async function GET() {
  try {
    const ctx = await requireTenantContext();
    const categories = await listCategories(ctx);
    return NextResponse.json({ categories });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = createCategorySchema.parse(body);
    const category = await createCategory(ctx, input);
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
