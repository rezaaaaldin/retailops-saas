"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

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
  sellingPrice: string;
}

interface CartLine {
  productId: string;
  quantity: number;
  discountType: "NONE" | "AMOUNT" | "PERCENT";
  discountValue: number;
}

export default function NewSalePage() {
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);

  const [locationId, setLocationId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "CARD" | "TRANSFER" | "EWALLET" | "OTHER"
  >("CASH");
  const [paymentStatus, setPaymentStatus] = useState<"PAID" | "UNPAID">("PAID");
  const [discountType, setDiscountType] = useState<
    "NONE" | "AMOUNT" | "PERCENT"
  >("NONE");
  const [discountValue, setDiscountValue] = useState("0");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<CartLine[]>([
    { productId: "", quantity: 1, discountType: "NONE", discountValue: 0 },
  ]);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `sale-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/locations").then((r) => r.json()),
      fetch("/api/products?status=active&pageSize=100").then((r) => r.json()),
    ])
      .then(([locData, prodData]) => {
        const locs = locData.locations ?? [];
        setLocations(locs);
        if (locs.length > 0) setLocationId(locs[0].id);
        setProducts(prodData.items ?? []);
      })
      .catch(() => {});
  }, []);

  const productMap = new Map(products.map((p) => [p.id, p]));

  function computeLineSubtotal(line: CartLine) {
    const p = productMap.get(line.productId);
    if (!p) return 0;
    const gross = Number(p.sellingPrice) * line.quantity;
    if (line.discountType === "PERCENT") {
      return Math.max(0, gross - (gross * Math.min(100, line.discountValue)) / 100);
    }
    if (line.discountType === "AMOUNT") {
      return Math.max(0, gross - Math.min(gross, line.discountValue));
    }
    return gross;
  }

  const previewSubtotal = lines.reduce(
    (sum, l) => sum + computeLineSubtotal(l),
    0
  );
  const orderDiscVal = Number(discountValue) || 0;
  const previewDiscount =
    discountType === "PERCENT"
      ? (previewSubtotal * Math.min(100, orderDiscVal)) / 100
      : discountType === "AMOUNT"
        ? Math.min(previewSubtotal, orderDiscVal)
        : 0;
  const previewTotal = Math.max(0, previewSubtotal - previewDiscount);

  function addLine() {
    setLines((prev) => [
      ...prev,
      { productId: "", quantity: 1, discountType: "NONE", discountValue: 0 },
    ]);
  }

  function removeLine(idx: number) {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateLine(idx: number, patch: Partial<CartLine>) {
    setLines((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);

    try {
      const validLines = lines.filter((l) => l.productId && l.quantity > 0);
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId,
          idempotencyKey,
          paymentStatus,
          paymentMethod,
          discountType,
          discountValue: Number(discountValue) || 0,
          notes,
          items: validLines,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: data?.error?.message ?? "Gagal menyimpan transaksi.",
        });
        return;
      }

      setStatusMsg({
        type: "success",
        text: `Transaksi ${data.transaction.transactionNumber} berhasil disimpan (Total: ${Number(data.transaction.totalAmount).toLocaleString("id-ID")}).`,
      });
      setLines([
        { productId: "", quantity: 1, discountType: "NONE", discountValue: 0 },
      ]);
      setDiscountType("NONE");
      setDiscountValue("0");
      setNotes("");
      setIdempotencyKey(
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `sale-${Date.now()}-${Math.random().toString(36).slice(2)}`
      );
    } catch {
      setStatusMsg({ type: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">
          Catat Penjualan Baru
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pilih lokasi, tambahkan produk, dan selesaikan transaksi. Stok akan
          dikurangi secara atomik.
        </p>
      </div>

      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-md border px-3 py-2 text-sm ${
            statusMsg.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-white p-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="sale-location"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Lokasi Penjualan <span aria-hidden="true">*</span>
            </label>
            <select
              id="sale-location"
              required
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sale-payment-method"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Metode Pembayaran
            </label>
            <select
              id="sale-payment-method"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value as
                    | "CASH"
                    | "CARD"
                    | "TRANSFER"
                    | "EWALLET"
                    | "OTHER"
                )
              }
              className="w-full min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="CASH">Tunai (Cash)</option>
              <option value="CARD">Kartu Debit/Kredit</option>
              <option value="TRANSFER">Transfer Bank</option>
              <option value="EWALLET">E-Wallet / QRIS</option>
              <option value="OTHER">Lainnya</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sale-payment-status"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Status Pembayaran
            </label>
            <select
              id="sale-payment-status"
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as "PAID" | "UNPAID")
              }
              className="w-full min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="PAID">Lunas (PAID)</option>
              <option value="UNPAID">Belum Lunas (UNPAID)</option>
            </select>
          </div>
        </div>

        <section
          aria-labelledby="sale-items-heading"
          className="rounded-md border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2
              id="sale-items-heading"
              className="text-base font-semibold text-slate-900"
            >
              Item Transaksi
            </h2>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Baris
            </button>
          </div>

          <div className="space-y-3">
            {lines.map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor={`line-prod-${idx}`}
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Produk <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id={`line-prod-${idx}`}
                    required
                    value={line.productId}
                    onChange={(e) =>
                      updateLine(idx, { productId: e.target.value })
                    }
                    className="w-full min-h-[40px] rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                  >
                    <option value="">-- Pilih Produk --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name} (
                        {Number(p.sellingPrice).toLocaleString("id-ID")})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor={`line-qty-${idx}`}
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Qty
                  </label>
                  <input
                    id={`line-qty-${idx}`}
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={line.quantity}
                    onChange={(e) =>
                      updateLine(idx, { quantity: Number(e.target.value) })
                    }
                    className="w-full min-h-[40px] rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor={`line-disc-${idx}`}
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Diskon Item
                  </label>
                  <div className="flex gap-1">
                    <select
                      id={`line-disc-${idx}`}
                      value={line.discountType}
                      onChange={(e) =>
                        updateLine(idx, {
                          discountType: e.target.value as
                            | "NONE"
                            | "AMOUNT"
                            | "PERCENT",
                        })
                      }
                      className="min-h-[40px] rounded border border-slate-300 bg-white px-2 text-xs text-slate-900"
                    >
                      <option value="NONE">Tidak</option>
                      <option value="AMOUNT">Rp</option>
                      <option value="PERCENT">%</option>
                    </select>
                    {line.discountType !== "NONE" && (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        aria-label="Nilai diskon item"
                        value={line.discountValue}
                        onChange={(e) =>
                          updateLine(idx, {
                            discountValue: Number(e.target.value),
                          })
                        }
                        className="w-full min-h-[40px] rounded border border-slate-300 bg-white px-2 text-sm text-slate-900"
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:col-span-2 sm:justify-end sm:gap-2">
                  <span className="font-mono text-sm font-medium text-slate-900">
                    {computeLineSubtotal(line).toLocaleString("id-ID")}
                  </span>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      aria-label="Hapus baris item"
                      onClick={() => removeLine(idx)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-200 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="order-discount-type"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Diskon Transaksi
              </label>
              <div className="flex gap-2">
                <select
                  id="order-discount-type"
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(
                      e.target.value as "NONE" | "AMOUNT" | "PERCENT"
                    )
                  }
                  className="min-h-[40px] rounded border border-slate-300 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="NONE">Tanpa Diskon</option>
                  <option value="AMOUNT">Nominal Tetap</option>
                  <option value="PERCENT">Persentase (%)</option>
                </select>
                {discountType !== "NONE" && (
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label="Nilai diskon transaksi"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full min-h-[40px] rounded border border-slate-300 px-3 text-sm text-slate-900"
                  />
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="sale-notes"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Catatan (Opsional)
              </label>
              <input
                id="sale-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full min-h-[40px] rounded border border-slate-300 px-3 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between border-t border-slate-200 pt-4 sm:border-t-0 sm:border-l sm:pl-6 sm:pt-0">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-mono">
                  {previewSubtotal.toLocaleString("id-ID")}
                </dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Diskon Transaksi</dt>
                <dd className="font-mono">
                  -{previewDiscount.toLocaleString("id-ID")}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <dt>Estimasi Total</dt>
                <dd className="font-mono">
                  {previewTotal.toLocaleString("id-ID")}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting}
              className="mt-4 w-full min-h-[44px] rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Memproses..." : "Selesaikan Transaksi"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
