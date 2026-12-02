import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  createLocation,
  listLocations,
} from "@/modules/company/company.service";
import { createLocationSchema } from "@/modules/company/validators";

export async function GET() {
  try {
    const ctx = await requireTenantContext();
    const locations = await listLocations(ctx);
    return NextResponse.json({ locations });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = createLocationSchema.parse(body);
    const location = await createLocation(ctx, input);
    return NextResponse.json({ location }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
