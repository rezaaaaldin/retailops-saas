"use client";

import { useCallback, useEffect, useState } from "react";
import { Package, Pencil, Plus, Power, Search } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface CategoryOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  unit: string;
  sellingPrice: string;
  isActive: boolean;
  categoryId: string | null;
  category: { id: string; name: string } | null;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  // Slide-over panel & form state
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [sellingPrice, setSellingPrice] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        status: filterStatus,
      });
      if (search.trim()) params.set("search", search.trim());
      if (filterCategory) params.set("categoryId", filterCategory);

      const res = await fetch(`/api/products?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setProducts(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, filterCategory, filterStatus]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => {});
  }, []);

  function openCreatePanel() {
    setEditingId(null);
    setSku("");
    setName("");
    setCategoryId("");
    setUnit("pcs");
    setSellingPrice("");
    setDescription("");
    setFormError(null);
    setPanelOpen(true);
  }

  function openEditPanel(p: ProductRow) {
    setEditingId(p.id);
    setSku(p.sku);
    setName(p.name);
    setCategoryId(p.categoryId ?? "");
    setUnit(p.unit);
    setSellingPrice(p.sellingPrice);
    setDescription(p.description ?? "");
    setFormError(null);
    setPanelOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku,
          name,
          categoryId: categoryId || null,
          unit,
          sellingPrice: Number(sellingPrice),
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal menyimpan produk.");
        return;
      }

      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: editingId
          ? "Produk berhasil diperbarui."
          : "Produk baru berhasil ditambahkan.",
      });
      await loadProducts();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(p: ProductRow) {
    setStatusMsg(null);
    const res = await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({
        type: "error",
        text: data?.error?.message ?? "Gagal mengubah status produk.",
      });
      return;
    }
    setStatusMsg({
      type: "success",
      text: `Produk '${p.name}' ${!p.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
    });
    await loadProducts();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Package className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Katalog Produk</h1>
            <p className="text-xs text-[#5f6c66]">
              Kelola SKU, kategori, satuan, dan harga jual produk perusahaan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreatePanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Produk</span>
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

      {/* Search & Filter Bar */}
      <search>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadProducts();
          }}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e5ebe8] bg-white p-4"
        >
          <div className="min-w-[220px] flex-1">
            <label
              htmlFor="product-search"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Cari Nama atau SKU
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="product-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Ketik nama produk atau SKU..."
                className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] py-1.5 pr-3 pl-9 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="w-44">
            <label
              htmlFor="filter-category"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Kategori
            </label>
            <select
              id="filter-category"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-3 py-1.5 text-sm text-slate-900"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="w-36">
            <label
              htmlFor="filter-status"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-3 py-1.5 text-sm text-slate-900"
            >
              <option value="all">Semua</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          <button
            type="submit"
            className="min-h-[40px] rounded-xl border border-[#d5ded9] bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-[#f3f6f4]"
          >
            Terapkan
          </button>
        </form>
      </search>

      {/* Products Table Card */}
      <section
        aria-labelledby="products-table-heading"
        className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="products-table-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Daftar Produk ({total})
          </h2>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="products-table-heading"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  SKU
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Nama Produk
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Satuan
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Harga Jual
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
                  <td colSpan={7} className="px-4 py-6 text-center text-[#5f6c66]">
                    Memuat katalog produk...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#5f6c66]">
                    Belum ada produk. Klik tombol{" "}
                    <span className="font-semibold text-slate-900">
                      Tambah Produk
                    </span>{" "}
                    di kanan atas untuk mulai menambahkan katalog.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 font-mono text-xs text-[#5f6c66]">
                      {p.sku}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {p.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5f6c66]">
                      {p.category?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {p.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900">
                      {Number(p.sellingPrice).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          p.isActive
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditPanel(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0d7a4e] hover:text-[#0d7a4e]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                        >
                          <Power className="h-3 w-3" aria-hidden="true" />
                          {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-[#5f6c66]">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#d5ded9] bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-[#f3f6f4] disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#d5ded9] bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-[#f3f6f4] disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {/* Slide-over Form Panel */}
      <SlideOverPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title={editingId ? "Edit Produk" : "Tambah Produk Baru"}
        subtitle="SKU harus unik di dalam perusahaan Anda."
        icon={<Package className="h-4 w-4" aria-hidden="true" />}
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
              htmlFor="prod-sku"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              SKU / Kode Produk <span aria-hidden="true">*</span>
            </label>
            <input
              id="prod-sku"
              name="sku"
              type="text"
              required
              minLength={2}
              maxLength={50}
              autoFocus
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={sku}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
              placeholder="Mis. PRD-001"
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 font-mono text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="prod-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Produk <span aria-hidden="true">*</span>
            </label>
            <input
              id="prod-name"
              name="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prod-category"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Kategori
              </label>
              <select
                id="prod-category"
                name="categoryId"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="">Tanpa Kategori</option>
                {categories
                  .filter((c) => c.isActive)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-unit"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Satuan <span aria-hidden="true">*</span>
              </label>
              <input
                id="prod-unit"
                name="unit"
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="pcs / box / kg"
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-price"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Harga Jual <span aria-hidden="true">*</span>
            </label>
            <input
              id="prod-price"
              name="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              required
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 font-mono text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Deskripsi (Opsional)
            </label>
            <textarea
              id="prod-desc"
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
              {saving
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan"
                  : "Simpan Produk"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
