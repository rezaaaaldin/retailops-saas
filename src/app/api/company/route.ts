import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import {
  getCompanyProfile,
  updateCompanyProfile,
} from "@/modules/company/company.service";
import { updateCompanyProfileSchema } from "@/modules/company/validators";

export async function GET() {
  try {
    const ctx = await requireTenantContext();
    const company = await getCompanyProfile(ctx);
    return NextResponse.json({ company, context: ctx });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = updateCompanyProfileSchema.parse(body);
    const updated = await updateCompanyProfile(ctx, input);
    return NextResponse.json({ company: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
