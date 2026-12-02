"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Repeat } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface LocationOption {
  id: string;
  name: string;
  code: string;
}

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
}

interface TransferRow {
  id: string;
  transferNumber: string;
  status: "DRAFT" | "IN_TRANSIT" | "RECEIVED" | "CANCELLED";
  notes: string | null;
  createdAt: string;
  fromLocation: { id: string; name: string };
  toLocation: { id: string; name: string };
  items: {
    id: string;
    quantity: number;
    product: { id: string; sku: string; name: string; unit: string };
  }[];
}

export default function StockTransfersPage() {
  const [transfers, setTransfers] = useState<TransferRow[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [multiBranchError, setMultiBranchError] = useState<string | null>(null);

  const [panelOpen, setPanelOpen] = useState(false);
  const [fromLocationId, setFromLocationId] = useState("");
  const [toLocationId, setToLocationId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadTransfers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/inventory/transfers");
      const data = await res.json();
      if (res.status === 403) {
        setMultiBranchError(
          data?.error?.message ??
            "Fitur transfer hanya tersedia untuk perusahaan multi-branch."
        );
        return;
      }
      if (res.ok) {
        setTransfers(data.transfers ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransfers();
    Promise.all([
      fetch("/api/locations").then((r) => r.json()),
      fetch("/api/products?status=active&pageSize=100").then((r) => r.json()),
    ])
      .then(([locData, prodData]) => {
        const locs = locData.locations ?? [];
        setLocations(locs);
        if (locs.length >= 2) {
          setFromLocationId(locs[0].id);
          setToLocationId(locs[1].id);
        }
        setProducts(prodData.items ?? []);
      })
      .catch(() => {});
  }, [loadTransfers]);

  function openCreatePanel() {
    setQuantity("");
    setNotes("");
    setFormError(null);
    setPanelOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/inventory/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromLocationId,
          toLocationId,
          notes,
          items: [{ productId, quantity: Number(quantity) }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Gagal membuat draft transfer.");
        return;
      }
      setPanelOpen(false);
      setStatusMsg({
        type: "success",
        text: `Draft transfer ${data.transfer.transferNumber} dibuat.`,
      });
      await loadTransfers();
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTransition(
    id: string,
    action: "SEND" | "RECEIVE" | "CANCEL"
  ) {
    setStatusMsg(null);
    const res = await fetch(`/api/inventory/transfers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({
        type: "error",
        text: data?.error?.message ?? "Gagal memproses transfer.",
      });
      return;
    }
    setStatusMsg({
      type: "success",
      text: `Status transfer diperbarui menjadi ${data.transfer.status}.`,
    });
    await loadTransfers();
  }

  if (multiBranchError) {
    return (
      <div className="rounded-2xl border border-[#e5ebe8] bg-white p-6">
        <h1 className="text-lg font-semibold text-slate-900">
          Transfer Stok Antar Cabang
        </h1>
        <p className="mt-2 text-sm text-[#5f6c66]">{multiBranchError}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Repeat className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Transfer Stok Antar Cabang
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Pindahkan persediaan antar lokasi dengan status pengiriman dan
              penerimaan yang tercatat.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreatePanel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Buat Transfer Baru</span>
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
          aria-label="Daftar transfer stok"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  No. Transfer
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Asal &rarr; Tujuan
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Item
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
                    Memuat daftar transfer...
                  </td>
                </tr>
              ) : transfers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#5f6c66]">
                    Belum ada transfer stok antar cabang.
                  </td>
                </tr>
              ) : (
                transfers.map((t) => (
                  <tr key={t.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {t.transferNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {t.fromLocation.name} &rarr; {t.toLocation.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {t.items
                        .map(
                          (i) =>
                            `${i.product.name} (${i.quantity} ${i.product.unit})`
                        )
                        .join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          t.status === "RECEIVED"
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : t.status === "IN_TRANSIT"
                              ? "bg-amber-50 text-amber-800"
                              : t.status === "CANCELLED"
                                ? "bg-red-50 text-red-700"
                                : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {t.status === "DRAFT" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleTransition(t.id, "SEND")}
                              className="rounded-lg bg-[#0d7a4e] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0a633f]"
                            >
                              Kirim
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTransition(t.id, "CANCEL")}
                              className="rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                            >
                              Batalkan
                            </button>
                          </>
                        )}
                        {t.status === "IN_TRANSIT" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleTransition(t.id, "RECEIVE")}
                              className="rounded-lg bg-[#0d7a4e] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0a633f]"
                            >
                              Terima Barang
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTransition(t.id, "CANCEL")}
                              className="rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#f3f6f4]"
                            >
                              Batalkan
                            </button>
                          </>
                        )}
                      </div>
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
        title="Buat Draft Transfer Baru"
        subtitle="Stok lokasi asal berkurang saat status berubah ke IN_TRANSIT."
        icon={<Repeat className="h-4 w-4" aria-hidden="true" />}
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
              htmlFor="trf-from"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Lokasi Asal <span aria-hidden="true">*</span>
            </label>
            <select
              id="trf-from"
              required
              autoFocus
              value={fromLocationId}
              onChange={(e) => setFromLocationId(e.target.value)}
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
              htmlFor="trf-to"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Lokasi Tujuan <span aria-hidden="true">*</span>
            </label>
            <select
              id="trf-to"
              required
              value={toLocationId}
              onChange={(e) => setToLocationId(e.target.value)}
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
              htmlFor="trf-product"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Produk <span aria-hidden="true">*</span>
            </label>
            <select
              id="trf-product"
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
              htmlFor="trf-qty"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Kuantitas <span aria-hidden="true">*</span>
            </label>
            <input
              id="trf-qty"
              type="number"
              step="0.001"
              min="0.001"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] px-3 py-2 font-mono text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="trf-notes"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Catatan (Opsional)
            </label>
            <input
              id="trf-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {saving ? "Menyimpan..." : "Buat Draft Transfer"}
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
