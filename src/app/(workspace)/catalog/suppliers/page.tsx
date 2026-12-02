"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Power, Search, Truck } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface SupplierRow {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  isActive: boolean;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/suppliers?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setSuppliers(data.items ?? []);
        setTotal(data.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  function openCreatePanel() {
    setEditingId(null);
    setName("");
    setContactName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNotes("");
    setFormError(null);
    setPanelOpen(true);
  }

  function openEditPanel(s: SupplierRow) {
    setEditingId(s.id);
    setName(s.name);
    setContactName(s.contactName ?? "");
    setPhone(s.phone ?? "");
    setEmail(s.email ?? "");
    setAddress(s.address ?? "");
    setNotes(s.notes ?? "");
    setFormError(null);
    setPanelOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      const url = editingId ? `/api/suppliers/${editingId}` : "/api/suppliers";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contactName,
          phone,
          email,
          address,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal menyimpan supplier.");
        return;
      }

      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: editingId
          ? "Data supplier diperbarui."
          : "Supplier baru ditambahkan.",
      });
      await loadSuppliers();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(s: SupplierRow) {
    setStatusMsg(null);
    const res = await fetch(`/api/suppliers/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({
        type: "error",
        text: data?.error?.message ?? "Gagal memperbarui status supplier.",
      });
      return;
    }
    setStatusMsg({
      type: "success",
      text: `Supplier '${s.name}' ${!s.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
    });
    await loadSuppliers();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Supplier</h1>
            <p className="text-xs text-[#5f6c66]">
              Catat data pemasok untuk penelusuran asal penerimaan stok.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreatePanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Supplier</span>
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

      <search>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadSuppliers();
          }}
          className="flex items-end gap-3 rounded-2xl border border-[#e5ebe8] bg-white p-4"
        >
          <div className="max-w-sm flex-1">
            <label
              htmlFor="supplier-search"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Cari Supplier
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="supplier-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nama supplier atau kontak..."
                className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] py-1.5 pr-3 pl-9 text-sm text-slate-900"
              />
            </div>
          </div>
          <button
            type="submit"
            className="min-h-[40px] rounded-xl border border-[#d5ded9] bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-[#f3f6f4]"
          >
            Cari
          </button>
        </form>
      </search>

      <section
        aria-labelledby="suppliers-table-heading"
        className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
      >
        <h2
          id="suppliers-table-heading"
          className="mb-3 text-sm font-semibold text-slate-900"
        >
          Daftar Supplier ({total})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="suppliers-table-heading"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Nama Supplier
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Kontak
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Telepon / Email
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
                    Memuat data supplier...
                  </td>
                </tr>
              ) : suppliers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#5f6c66]">
                    Belum ada supplier terdaftar. Klik{" "}
                    <span className="font-semibold text-slate-900">
                      Tambah Supplier
                    </span>{" "}
                    untuk menambahkan.
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {s.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {s.contactName || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5f6c66]">
                      {s.phone || "-"}
                      {s.email ? ` • ${s.email}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          s.isActive
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {s.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditPanel(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0d7a4e] hover:text-[#0d7a4e]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                        >
                          <Power className="h-3 w-3" aria-hidden="true" />
                          {s.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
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
        title={editingId ? "Edit Supplier" : "Tambah Supplier Baru"}
        subtitle="Informasi pemasok dapat dikaitkan dengan penerimaan stok."
        icon={<Truck className="h-4 w-4" aria-hidden="true" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
              htmlFor="sup-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Supplier <span aria-hidden="true">*</span>
            </label>
            <input
              id="sup-name"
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
              htmlFor="sup-contact"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Kontak (PIC)
            </label>
            <input
              id="sup-contact"
              name="contactName"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sup-phone"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Nomor Telepon
              </label>
              <input
                id="sup-phone"
                name="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="sup-email"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Email
              </label>
              <input
                id="sup-email"
                name="email"
                type="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sup-address"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Alamat
            </label>
            <textarea
              id="sup-address"
              name="address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="sup-notes"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Catatan (Opsional)
            </label>
            <textarea
              id="sup-notes"
              name="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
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
              {saving
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan"
                  : "Simpan Supplier"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
