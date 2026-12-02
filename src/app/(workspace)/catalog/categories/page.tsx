"use client";

import { useEffect, useState } from "react";
import { Plus, Power, Tags } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface CategoryRow {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  _count: { products: number };
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function loadCategories() {
    setLoading(true);
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (res.ok) setCategories(data.categories ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function openCreatePanel() {
    setName("");
    setDescription("");
    setFormError(null);
    setPanelOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal menambah kategori.");
        return;
      }
      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: "Kategori baru berhasil ditambahkan.",
      });
      await loadCategories();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(c: CategoryRow) {
    setStatusMsg(null);
    const res = await fetch(`/api/categories/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({
        type: "error",
        text: data?.error?.message ?? "Gagal memperbarui kategori.",
      });
      return;
    }
    setStatusMsg({
      type: "success",
      text: `Status kategori '${c.name}' diperbarui.`,
    });
    await loadCategories();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Tags className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Kategori Produk
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Kelompokkan produk untuk mempermudah pencarian katalog dan
              laporan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreatePanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Kategori</span>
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

      <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
        <div
          tabIndex={0}
          role="region"
          aria-label="Daftar kategori produk"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Nama Kategori
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Deskripsi
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Jumlah Produk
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
                    Memuat kategori...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#5f6c66]">
                    Belum ada kategori produk. Klik tombol{" "}
                    <span className="font-semibold text-slate-900">
                      Tambah Kategori
                    </span>{" "}
                    untuk membuat kategori pertama.
                  </td>
                </tr>
              ) : (
                categories.map((c) => (
                  <tr key={c.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5f6c66]">
                      {c.description || "-"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {c._count.products} produk
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.isActive
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                      >
                        <Power className="h-3 w-3" aria-hidden="true" />
                        {c.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SlideOverPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Tambah Kategori Baru"
        subtitle="Kategori membantu mengelompokkan produk dan laporan."
        icon={<Tags className="h-4 w-4" aria-hidden="true" />}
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
              htmlFor="cat-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Kategori <span aria-hidden="true">*</span>
            </label>
            <input
              id="cat-name"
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
              htmlFor="cat-desc"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Deskripsi (Opsional)
            </label>
            <textarea
              id="cat-desc"
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              {saving ? "Menyimpan..." : "Simpan Kategori"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
