"use client";

import { useEffect, useState } from "react";
import { MapPin, Plus, Power } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface LocationRow {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  isPrimary: boolean;
  isActive: boolean;
}

export default function LocationsSettingsPage() {
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function loadLocations() {
    setLoading(true);
    try {
      const res = await fetch("/api/locations");
      const data = await res.json();
      if (res.ok) {
        setLocations(data.locations ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLocations();
  }, []);

  function openCreatePanel() {
    setName("");
    setCode("");
    setAddress("");
    setPhone("");
    setFormError(null);
    setPanelOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      const res = await fetch("/api/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, address, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal menambah lokasi.");
        return;
      }
      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: "Lokasi baru dan gudang utamanya berhasil ditambahkan.",
      });
      await loadLocations();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(loc: LocationRow) {
    setStatusMsg(null);
    const res = await fetch(`/api/locations/${loc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !loc.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({
        type: "error",
        text: data?.error?.message ?? "Gagal mengubah status lokasi.",
      });
      return;
    }
    setStatusMsg({
      type: "success",
      text: `Status lokasi '${loc.name}' diperbarui.`,
    });
    await loadLocations();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {locations.length > 1 ? "Cabang & Lokasi" : "Lokasi Operasional"}
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Setiap lokasi memiliki saldo stok dan catatan transaksi
              tersendiri.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreatePanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Lokasi</span>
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
        aria-labelledby="locations-table-heading"
        className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
      >
        <h2
          id="locations-table-heading"
          className="mb-3 text-sm font-semibold text-slate-900"
        >
          Daftar Lokasi ({locations.length})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="locations-table-heading"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Kode
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Nama
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Alamat / Telepon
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
                    Memuat data lokasi...
                  </td>
                </tr>
              ) : (
                locations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 font-mono text-xs text-[#5f6c66]">
                      {loc.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {loc.name}
                      {loc.isPrimary && (
                        <span className="ml-2 rounded-full bg-[#f3f6f4] px-2 py-0.5 text-[10px] font-semibold text-[#5f6c66]">
                          Utama
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5f6c66]">
                      {loc.address || "-"}
                      {loc.phone ? ` • ${loc.phone}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          loc.isActive
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {loc.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(loc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                      >
                        <Power className="h-3 w-3" aria-hidden="true" />
                        {loc.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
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
        title="Tambah Cabang / Lokasi Baru"
        subtitle="Menambahkan lokasi kedua akan mengaktifkan fitur multi-branch."
        icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
      >
        <form onSubmit={handleCreate} className="space-y-4">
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
              htmlFor="loc-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Lokasi <span aria-hidden="true">*</span>
            </label>
            <input
              id="loc-name"
              name="name"
              type="text"
              required
              autoFocus
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mis. Cabang Bandung"
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="loc-code"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Kode Lokasi <span aria-hidden="true">*</span>
            </label>
            <input
              id="loc-code"
              name="code"
              type="text"
              required
              minLength={2}
              maxLength={20}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Mis. BDG-01"
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 font-mono text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="loc-address"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Alamat (Opsional)
            </label>
            <textarea
              id="loc-address"
              name="address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="loc-phone"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Telepon (Opsional)
            </label>
            <input
              id="loc-phone"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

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
              {saving ? "Menyimpan..." : "Simpan Lokasi"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
