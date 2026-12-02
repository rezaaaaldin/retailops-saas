"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface WorkspaceItem {
  tenantId: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  isDemo: boolean;
  role: string;
}

export default function WorkspacesPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/auth/workspaces");
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        setWorkspaces(data.workspaces ?? []);
        setActiveTenantId(data.activeTenantId ?? null);
      } catch {
        setError("Gagal memuat daftar workspace.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  async function selectWorkspace(tenantId: string) {
    setError(null);
    const res = await fetch("/api/auth/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data?.error?.message ?? "Gagal memilih workspace.");
      return;
    }
    router.push("/overview");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-xl font-semibold text-slate-900">
          Pilih Workspace Perusahaan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pilih perusahaan yang ingin Anda akses pada sesi ini.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Memuat workspace...</p>
        ) : workspaces.length === 0 ? (
          <p className="mt-6 text-sm text-slate-600">
            Akun Anda belum tergabung dalam workspace perusahaan mana pun.
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-slate-200 rounded-md border border-slate-200">
            {workspaces.map((ws) => (
              <li key={ws.tenantId}>
                <button
                  type="button"
                  onClick={() => selectWorkspace(ws.tenantId)}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-slate-50"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {ws.name}
                      </span>
                      {ws.isDemo && (
                        <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                          DEMO
                        </span>
                      )}
                      {activeTenantId === ws.tenantId && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                          Aktif
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Role: {ws.role} • {ws.currency} • {ws.timezone}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-700">
                    Buka &rarr;
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
