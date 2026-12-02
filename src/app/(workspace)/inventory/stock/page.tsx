"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Layers, Plus, Search } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface OptionItem {
  id: string;
  name: string;
  code?: string;
  sku?: string;
  unit?: string;
}

interface BalanceRow {
  id: string;
  locationId: string;
  location: { id: string; name: string; code: string };
  productId: string;
  product: { id: string; sku: string; name: string; unit: string };
  quantity: number;
  minStock: number;
  isLowStock: boolean;
}

export default function StockOverviewPage() {
  const [balances, setBalances] = useState<BalanceRow[]>([]);
  const [locations, setLocations] = useState<OptionItem[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [suppliers, setSuppliers] = useState<OptionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [filterLocation, setFilterLocation] = useState("");
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Slide-over movement panel
  const [panelOpen, setPanelOpen] = useState(false);
  const [action, setAction] = useState<"RECEIVING" | "ISSUE" | "ADJUSTMENT">(
    "RECEIVING"
  );
  const [direction, setDirection] = useState<"IN" | "OUT">("IN");
  const [locationId, setLocationId] = useState("");
  const [productId, setProductId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadBalances = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterLocation) params.set("locationId", filterLocation);
      if (search.trim()) params.set("search", search.trim());
      if (lowStockOnly) params.set("lowStockOnly", "true");

      const res = await fetch(`/api/inventory/balances?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setBalances(data.items ?? []);
        setTotal(data.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [filterLocation, search, lowStockOnly]);

  useEffect(() => {
    loadBalances();
  }, [loadBalances]);

  useEffect(() => {
    Promise.all([
      fetch("/api/locations").then((r) => r.json()),
      fetch("/api/products?status=active&pageSize=100").then((r) => r.json()),
      fetch("/api/suppliers?status=active&pageSize=100").then((r) => r.json()),
    ])
      .then(([locData, prodData, supData]) => {
        const locs = locData.locations ?? [];
        setLocations(locs);
        if (locs.length > 0 && !locationId) setLocationId(locs[0].id);
        setProducts(prodData.items ?? []);
        setSuppliers(supData.items ?? []);
      })
      .catch(() => {});
  }, [locationId]);

  function openMovementPanel() {
    setQuantity("");
    setUnitCost("");
    setReason("");
    setFormError(null);
    setPanelOpen(true);
  }

  async function handleMovementSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      const payload =
        action === "RECEIVING"
          ? {
              action,
              locationId,
              productId,
              supplierId: supplierId || undefined,
              quantity: Number(quantity),
              unitCost: unitCost ? Number(unitCost) : undefined,
              reason,
            }
          : action === "ISSUE"
            ? {
                action,
                locationId,
                productId,
                quantity: Number(quantity),
                reason,
              }
            : {
                action,
                locationId,
                productId,
                direction,
                quantity: Number(quantity),
                reason,
              };

      const res = await fetch("/api/inventory/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal mencatat pergerakan stok.");
        return;
      }

      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: `Pergerakan stok tercatat. Saldo terbaru: ${data.balanceQuantity}.`,
      });
      await loadBalances();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Stok Persediaan
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Pantau saldo stok per produk dan lokasi serta peringatan stok
              rendah.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openMovementPanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Catat Pergerakan Stok</span>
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
            loadBalances();
          }}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e5ebe8] bg-white p-4"
        >
          <div className="min-w-[200px] flex-1">
            <label
              htmlFor="stock-search"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Cari Produk / SKU
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="stock-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ketik nama produk atau SKU..."
                className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] py-1.5 pr-3 pl-9 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="w-48">
            <label
              htmlFor="stock-loc-filter"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Lokasi
            </label>
            <select
              id="stock-loc-filter"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-3 py-1.5 text-sm text-slate-900"
            >
              <option value="">Semua Lokasi Diizinkan</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex min-h-[40px] items-center gap-2 rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-3 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
            />
            <span>Hanya Stok Rendah</span>
          </label>
        </form>
      </search>

      <section
        aria-labelledby="stock-table-heading"
        className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
      >
        <h2
          id="stock-table-heading"
          className="mb-3 text-sm font-semibold text-slate-900"
        >
          Saldo Stok ({total})
        </h2>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="stock-table-heading"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Lokasi
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  SKU
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Produk
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Stok Tersedia
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Batas Min.
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Kondisi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ebe8]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[#5f6c66]">
                    Memuat saldo stok...
                  </td>
                </tr>
              ) : balances.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[#5f6c66]"
                  >
                    Belum ada catatan saldo stok. Klik{" "}
                    <span className="font-semibold text-slate-900">
                      Catat Pergerakan Stok
                    </span>{" "}
                    untuk menerima stok masuk.
                  </td>
                </tr>
              ) : (
                balances.map((b) => (
                  <tr key={b.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {b.location.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5f6c66]">
                      {b.product.sku}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {b.product.name}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900">
                      {b.quantity} {b.product.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#5f6c66]">
                      {b.minStock}
                    </td>
                    <td className="px-4 py-3">
                      {b.isLowStock ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          <AlertTriangle
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          Stok Rendah
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-[#e6f4ee] px-2.5 py-0.5 text-[11px] font-semibold text-[#0d7a4e]">
                          Aman
                        </span>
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
        title="Catat Pergerakan Stok"
        subtitle="Semua perubahan stok tercatat ke dalam ledger audit."
        icon={<Layers className="h-4 w-4" aria-hidden="true" />}
      >
        <form onSubmit={handleMovementSubmit} className="space-y-4">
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
              htmlFor="mov-action"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Jenis Aktivitas <span aria-hidden="true">*</span>
            </label>
            <select
              id="mov-action"
              autoFocus
              value={action}
              onChange={(e) =>
                setAction(
                  e.target.value as "RECEIVING" | "ISSUE" | "ADJUSTMENT"
                )
              }
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            >
              <option value="RECEIVING">Penerimaan Stok (Masuk)</option>
              <option value="ISSUE">Pengeluaran Stok (Keluar)</option>
              <option value="ADJUSTMENT">Penyesuaian Stok (Opname)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="mov-location"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Lokasi <span aria-hidden="true">*</span>
            </label>
            <select
              id="mov-location"
              required
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="mov-product"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Produk <span aria-hidden="true">*</span>
            </label>
            <select
              id="mov-product"
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            >
              <option value="">-- Pilih Produk --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="mov-qty"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Kuantitas <span aria-hidden="true">*</span>
            </label>
            <input
              id="mov-qty"
              type="number"
              step="0.001"
              min="0.001"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 font-mono text-base text-slate-900"
            />
          </div>

          {action === "RECEIVING" && (
            <>
              <div>
                <label
                  htmlFor="mov-supplier"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Supplier (Opsional)
                </label>
                <select
                  id="mov-supplier"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
                >
                  <option value="">Tanpa Supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mov-cost"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Harga Beli / Unit (Opsional)
                </label>
                <input
                  id="mov-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 font-mono text-base text-slate-900"
                />
              </div>
            </>
          )}

          {action === "ADJUSTMENT" && (
            <div>
              <label
                htmlFor="mov-direction"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Arah Penyesuaian <span aria-hidden="true">*</span>
              </label>
              <select
                id="mov-direction"
                value={direction}
                onChange={(e) => setDirection(e.target.value as "IN" | "OUT")}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="IN">Tambah (+)</option>
                <option value="OUT">Kurangi (-)</option>
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="mov-reason"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Alasan / Catatan{" "}
              {action !== "RECEIVING" && <span aria-hidden="true">*</span>}
            </label>
            <input
              id="mov-reason"
              type="text"
              required={action !== "RECEIVING"}
              minLength={action !== "RECEIVING" ? 3 : undefined}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                action === "RECEIVING"
                  ? "No. surat jalan / catatan penerimaan (opsional)"
                  : "Wajib diisi (mis. barang rusak, selisih opname)"
              }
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
              {saving ? "Memproses..." : "Simpan Pergerakan"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
