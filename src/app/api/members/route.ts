import { NextResponse } from "next/server";
import { handleApiError } from "@/core/errors";
import { requireTenantContext } from "@/core/tenant/context";
import { inviteMember, listMembers } from "@/modules/company/company.service";
import { inviteMemberSchema } from "@/modules/company/validators";

export async function GET() {
  try {
    const ctx = await requireTenantContext();
    const members = await listMembers(ctx);
    return NextResponse.json({ members });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantContext();
    const body = await req.json();
    const input = inviteMemberSchema.parse(body);
    const member = await inviteMember(ctx, input);
    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
