"use client";

import { useEffect, useState } from "react";
import { Plus, Power, Users } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface LocationOption {
  id: string;
  name: string;
  code: string;
}

interface MemberRow {
  id: string;
  role: "OWNER" | "ADMIN" | "STAFF";
  isPrimaryOwner: boolean;
  status: "ACTIVE" | "DISABLED";
  locationScopeMode: "ALL" | "RESTRICTED";
  canManageCatalog: boolean;
  canManageInventory: boolean;
  canCreateSale: boolean;
  canVoidSale: boolean;
  canViewReports: boolean;
  user: { id: string; name: string; email: string };
  locationAccess: { location: LocationOption }[];
}

export default function UsersSettingsPage() {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [panelOpen, setPanelOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "STAFF">("STAFF");
  const [locationScopeMode, setLocationScopeMode] = useState<
    "ALL" | "RESTRICTED"
  >("RESTRICTED");
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [canManageCatalog, setCanManageCatalog] = useState(false);
  const [canManageInventory, setCanManageInventory] = useState(false);
  const [canCreateSale, setCanCreateSale] = useState(true);
  const [canVoidSale, setCanVoidSale] = useState(false);
  const [canViewReports, setCanViewReports] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function loadData() {
    setLoading(true);
    try {
      const [mRes, lRes] = await Promise.all([
        fetch("/api/members"),
        fetch("/api/locations"),
      ]);
      const mData = await mRes.json();
      const lData = await lRes.json();
      if (mRes.ok) setMembers(mData.members ?? []);
      if (lRes.ok) setLocations(lData.locations ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openInvitePanel() {
    setEmail("");
    setName("");
    setPassword("");
    handleRoleChange("STAFF");
    setSelectedLocations([]);
    setFormError(null);
    setPanelOpen(true);
  }

  function handleRoleChange(nextRole: "ADMIN" | "STAFF") {
    setRole(nextRole);
    if (nextRole === "ADMIN") {
      setLocationScopeMode("ALL");
      setCanManageCatalog(true);
      setCanManageInventory(true);
      setCanCreateSale(true);
      setCanVoidSale(true);
      setCanViewReports(true);
    } else {
      setLocationScopeMode("RESTRICTED");
      setCanManageCatalog(false);
      setCanManageInventory(false);
      setCanCreateSale(true);
      setCanVoidSale(false);
      setCanViewReports(false);
    }
  }

  function toggleLocationSelection(id: string) {
    setSelectedLocations((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          password: password || undefined,
          role,
          locationScopeMode,
          allowedLocationIds:
            locationScopeMode === "RESTRICTED" ? selectedLocations : [],
          permissions: {
            canManageCatalog,
            canManageInventory,
            canCreateSale,
            canVoidSale,
            canViewReports,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal menambahkan pengguna.");
        return;
      }
      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: "Pengguna berhasil ditambahkan ke workspace.",
      });
      await loadData();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleMemberStatus(member: MemberRow) {
    setStatusMsg(null);
    const nextStatus = member.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    const res = await fetch(`/api/members/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({
        type: "error",
        text: data?.error?.message ?? "Gagal mengubah status pengguna.",
      });
      return;
    }
    setStatusMsg({
      type: "success",
      text: `Status ${member.user.email} diperbarui menjadi ${nextStatus}.`,
    });
    await loadData();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Pengguna & Role
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Kelola tim operasional dengan 3 role utama (Owner, Admin, Staff),
              izin modul, dan cakupan lokasi.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openInvitePanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-4 py-2.5 text-sm ${
            statusMsg.type === "success"
              ? "border-emerald-200 bg-[#e6f4ee] text-[#0d7a4e]"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <section
        aria-labelledby="members-table-heading"
        className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
      >
        <h2
          id="members-table-heading"
          className="mb-3 text-sm font-semibold text-slate-900"
        >
          Daftar Anggota Workspace ({members.length})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="members-table-heading"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Pengguna
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Role
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cakupan Lokasi
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ebe8]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#5f6c66]">
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {m.user.name}
                      </p>
                      <p className="text-xs text-[#5f6c66]">{m.user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                      {m.role}
                      {m.isPrimaryOwner && (
                        <span className="ml-1.5 rounded-full bg-[#f3f6f4] px-2 py-0.5 text-[10px] font-medium text-[#5f6c66]">
                          Utama
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5f6c66]">
                      {m.role === "OWNER" || m.locationScopeMode === "ALL"
                        ? "Semua Lokasi"
                        : m.locationAccess.length === 0
                          ? "Belum ada lokasi"
                          : m.locationAccess
                              .map((la) => la.location.name)
                              .join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          m.status === "ACTIVE"
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {m.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {!m.isPrimaryOwner && (
                        <button
                          type="button"
                          onClick={() => toggleMemberStatus(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                        >
                          <Power className="h-3 w-3" aria-hidden="true" />
                          {m.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <SlideOverPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Tambah Pengguna Baru"
        subtitle="Tetapkan role, cakupan lokasi, dan izin modul operasional."
        icon={<Users className="h-4 w-4" aria-hidden="true" />}
      >
        <form onSubmit={handleInvite} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="member-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Lengkap <span aria-hidden="true">*</span>
            </label>
            <input
              id="member-name"
              name="name"
              type="text"
              required
              autoFocus
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="member-email"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              id="member-email"
              name="email"
              type="email"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="member-password"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Password Awal
            </label>
            <input
              id="member-password"
              name="password"
              type="password"
              minLength={8}
              autoComplete="new-password"
              aria-describedby="member-pw-help"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
            <p id="member-pw-help" className="mt-1 text-xs text-[#5f6c66]">
              Wajib diisi jika email belum memiliki akun RetailOps.
            </p>
          </div>

          <div>
            <label
              htmlFor="member-role"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Role <span aria-hidden="true">*</span>
            </label>
            <select
              id="member-role"
              name="role"
              value={role}
              onChange={(e) =>
                handleRoleChange(e.target.value as "ADMIN" | "STAFF")
              }
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            >
              <option value="STAFF">Staff (Operasional)</option>
              <option value="ADMIN">Admin (Pengelola)</option>
            </select>
          </div>

          <fieldset className="rounded-xl border border-[#e5ebe8] p-3.5">
            <legend className="px-1 text-xs font-semibold uppercase text-[#5f6c66]">
              Cakupan Lokasi
            </legend>
            <div className="mt-2 flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="radio"
                  name="locationScopeMode"
                  value="ALL"
                  checked={locationScopeMode === "ALL"}
                  onChange={() => setLocationScopeMode("ALL")}
                />
                Semua Lokasi
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="radio"
                  name="locationScopeMode"
                  value="RESTRICTED"
                  checked={locationScopeMode === "RESTRICTED"}
                  onChange={() => setLocationScopeMode("RESTRICTED")}
                />
                Lokasi Tertentu
              </label>
            </div>

            {locationScopeMode === "RESTRICTED" && (
              <div className="mt-3 space-y-2">
                {locations.map((loc) => (
                  <label
                    key={loc.id}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={selectedLocations.includes(loc.id)}
                      onChange={() => toggleLocationSelection(loc.id)}
                    />
                    <span>
                      {loc.name} ({loc.code})
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <fieldset className="rounded-xl border border-[#e5ebe8] p-3.5">
            <legend className="px-1 text-xs font-semibold uppercase text-[#5f6c66]">
              Izin Modul
            </legend>
            <div className="mt-2 space-y-2">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={canCreateSale}
                  onChange={(e) => setCanCreateSale(e.target.checked)}
                />
                Catat Penjualan
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={canManageInventory}
                  onChange={(e) => setCanManageInventory(e.target.checked)}
                />
                Kelola Stok & Pergerakan
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={canManageCatalog}
                  onChange={(e) => setCanManageCatalog(e.target.checked)}
                />
                Kelola Katalog & Supplier
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={canVoidSale}
                  onChange={(e) => setCanVoidSale(e.target.checked)}
                />
                Void Transaksi
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={canViewReports}
                  onChange={(e) => setCanViewReports(e.target.checked)}
                />
                Lihat Dashboard & Laporan
              </label>
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-2 border-t border-[#e5ebe8] pt-4">
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="min-h-[42px] rounded-xl border border-[#d5ded9] bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#f3f6f4]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-[#0d7a4e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0a633f] disabled:opacity-60"
            >
              {saving ? "Menambahkan..." : "Tambah Pengguna"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
