import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/core/tenant/context";

export default async function HomePage() {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login");
  }
  if (!session.activeTenantId) {
    redirect("/workspaces");
  }
  redirect("/overview");
}
