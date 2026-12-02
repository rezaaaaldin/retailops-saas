"use client";

import { useEffect, useState } from "react";
import { Building2, FileText, MapPin, Settings, Users } from "lucide-react";
import CompanySettingsPage from "./company/page";
import LocationsSettingsPage from "./locations/page";
import UsersSettingsPage from "./users/page";

type SettingsTab = "company" | "locations" | "users" | "audit";

interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
  actor: { name: string; email: string } | null;
}

function AuditLogTab() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/audit-logs")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          setError(d?.error?.message ?? "Gagal memuat audit log.");
          return;
        }
        setLogs(d.logs ?? []);
      })
      .catch(() => setError("Gagal terhubung ke server."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Audit Log</h2>
          <p className="text-xs text-[#5f6c66]">
            Rekam jejak aktivitas sensitif dan perubahan konfigurasi workspace.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Tabel riwayat audit log"
        className="table-region"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Waktu
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Aktor
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Aksi
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Ringkasan
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5ebe8]">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-[#5f6c66]">
                  Memuat audit log...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-[#5f6c66]">
                  Belum ada catatan audit.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#f8faf9]">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-[#5f6c66]">
                    {new Date(log.createdAt).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-700">
                    {log.actor?.email ?? "Sistem"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-800">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-slate-800">
                    {log.summary}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function UnifiedSettingsPage() {
  const [role, setRole] = useState<"OWNER" | "ADMIN" | "STAFF" | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>("locations");

  useEffect(() => {
    fetch("/api/company")
      .then((r) => r.json())
      .then((d) => {
        const userRole = d?.context?.role ?? "ADMIN";
        setRole(userRole);
        if (userRole === "OWNER") {
          setActiveTab("company");
        } else {
          setActiveTab("locations");
        }
      })
      .catch(() => setRole("ADMIN"));
  }, []);

  const isOwner = role === "OWNER";

  const allTabs: {
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      id: "company",
      label: "Profil Perusahaan",
      icon: <Building2 className="h-4 w-4" aria-hidden="true" />,
      visible: isOwner,
    },
    {
      id: "locations",
      label: "Lokasi & Cabang",
      icon: <MapPin className="h-4 w-4" aria-hidden="true" />,
      visible: true,
    },
    {
      id: "users",
      label: "Pengguna & Role",
      icon: <Users className="h-4 w-4" aria-hidden="true" />,
      visible: true,
    },
    {
      id: "audit",
      label: "Audit Log",
      icon: <FileText className="h-4 w-4" aria-hidden="true" />,
      visible: isOwner,
    },
  ];
  const tabs = allTabs.filter((t) => t.visible);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Settings className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Pengaturan Workspace
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Kelola profil perusahaan, cabang operasional, tim, dan jejak audit
              dari satu tempat.
            </p>
          </div>
        </div>
      </div>

      {/* Unified Segmented Pill Tabs */}
      <div
        role="tablist"
        aria-label="Kategori pengaturan"
        className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#e2e8e5] bg-white p-1.5 shadow-2xs"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0d7a4e] text-white shadow-xs"
                  : "text-[#5f6c66] hover:bg-[#f3f6f4] hover:text-slate-900"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === "company" && isOwner && <CompanySettingsPage />}
        {activeTab === "locations" && <LocationsSettingsPage />}
        {activeTab === "users" && <UsersSettingsPage />}
        {activeTab === "audit" && isOwner && <AuditLogTab />}
      </div>
    </div>
  );
}
