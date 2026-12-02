import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  getAuthenticatedSession,
  requireTenantContext,
} from "@/core/tenant/context";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login");
  }
  if (!session.activeTenantId) {
    redirect("/workspaces");
  }

  let ctx;
  try {
    ctx = await requireTenantContext();
  } catch {
    redirect("/workspaces");
  }

  return <AppShell ctx={ctx}>{children}</AppShell>;
}
