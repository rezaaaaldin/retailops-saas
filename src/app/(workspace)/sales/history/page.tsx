"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, Receipt, Search } from "lucide-react";
import { SlideOverPanel } from "@/components/SlideOverPanel";

interface SaleRow {
  id: string;
  transactionNumber: string;
  status: "COMPLETED" | "VOIDED";
  paymentStatus: "PAID" | "UNPAID";
  paymentMethod: string;
  totalAmount: number;
  voidReason: string | null;
  createdAt: string;
  location: { id: string; name: string };
  cashier: { id: string; name: string } | null;
  _count: { items: number };
}

interface SaleDetail extends SaleRow {
  subtotalAmount: number;
  discountAmount: number;
  notes: string | null;
  items: {
    id: string;
    skuSnapshot: string;
    productNameSnapshot: string;
    unitSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
    discountAmount: number;
    lineTotal: number;
  }[];
}

export default function SalesHistoryPage() {
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selected, setSelected] = useState<SaleDetail | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voiding, setVoiding] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ status: statusFilter });
      if (search.trim()) params.set("search", search.trim());
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/sales?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setSales(data.items ?? []);
        setTotal(data.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  async function openDetail(id: string) {
    setVoidError(null);
    const res = await fetch(`/api/sales/${id}`);
    const data = await res.json();
    if (res.ok) {
      setSelected(data.sale);
      setVoidReason("");
    }
  }

  async function handleVoid(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setVoiding(true);
    setVoidError(null);
    try {
      const res = await fetch(`/api/sales/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voidReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVoidError(data?.error?.message ?? "Gagal membatalkan transaksi.");
        return;
      }
      setStatusMsg({
        type: "success",
        text: `Transaksi ${selected.transactionNumber} berhasil di-void dan stok dikembalikan.`,
      });
      setSelected(null);
      await loadSales();
    } finally {
      setVoiding(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
            <Receipt className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Riwayat Transaksi Penjualan
            </h1>
            <p className="text-xs text-[#5f6c66]">
              Tinjau detail transaksi, status pembayaran, atau lakukan void
              tercatat ({total} transaksi).
            </p>
          </div>
        </div>

        <Link
          href="/sales/new"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0d7a4e] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Penjualan Baru</span>
        </Link>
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
            loadSales();
          }}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e5ebe8] bg-white p-4"
        >
          <div className="min-w-[180px] flex-1">
            <label
              htmlFor="sale-search"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Nomor Transaksi
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="sale-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="INV-..."
                className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] py-1.5 pr-3 pl-9 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="w-40">
            <label
              htmlFor="sale-status"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Status
            </label>
            <select
              id="sale-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-3 py-1.5 text-sm text-slate-900"
            >
              <option value="all">Semua</option>
              <option value="COMPLETED">Selesai</option>
              <option value="VOIDED">Dibatalkan (Void)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sale-from"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Dari Tanggal
            </label>
            <input
              id="sale-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-2.5 py-1.5 text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="sale-to"
              className="mb-1 block text-xs font-medium text-[#5f6c66]"
            >
              Sampai Tanggal
            </label>
            <input
              id="sale-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="min-h-[40px] rounded-xl border border-[#d5ded9] bg-[#f8faf9] px-2.5 py-1.5 text-sm text-slate-900"
            />
          </div>
        </form>
      </search>

      <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
        <div
          tabIndex={0}
          role="region"
          aria-label="Tabel riwayat transaksi"
          className="table-region"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  No. Transaksi
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Waktu
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Lokasi
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Pembayaran
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Total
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
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#5f6c66]">
                    Belum ada transaksi penjualan.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.id} className="hover:bg-[#f8faf9]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {s.transactionNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#5f6c66]">
                      {new Date(s.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {s.location.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {s.paymentMethod} ({s.paymentStatus})
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900">
                      {s.totalAmount.toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          s.status === "COMPLETED"
                            ? "bg-[#e6f4ee] text-[#0d7a4e]"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {s.status === "COMPLETED" ? "Selesai" : "Void"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openDetail(s.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0d7a4e] hover:text-[#0d7a4e]"
                      >
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        Detail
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
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `Transaksi ${selected.transactionNumber}`
            : "Detail Transaksi"
        }
        subtitle={
          selected
            ? `${selected.location.name} • Kasir: ${selected.cashier?.name ?? "-"}`
            : undefined
        }
        icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center justify-between rounded-xl bg-[#f3f6f4] px-3.5 py-2.5 text-xs">
              <span className="text-[#5f6c66]">
                {selected.paymentMethod} ({selected.paymentStatus})
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  selected.status === "COMPLETED"
                    ? "bg-[#e6f4ee] text-[#0d7a4e]"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {selected.status === "COMPLETED" ? "Selesai" : "Void"}
              </span>
            </div>

            {selected.voidReason && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <span className="font-semibold">Alasan Void:</span>{" "}
                {selected.voidReason}
              </div>
            )}

            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#e5ebe8] text-xs uppercase text-[#5f6c66]">
                <tr>
                  <th scope="col" className="py-2 font-medium">
                    Produk
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Qty
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ebe8]">
                {selected.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5">
                      <p className="text-xs font-semibold text-slate-900">
                        {item.productNameSnapshot}
                      </p>
                      <p className="font-mono text-[11px] text-[#5f6c66]">
                        {item.skuSnapshot} • @
                        {item.unitPriceSnapshot.toLocaleString("id-ID")}
                      </p>
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs text-slate-700">
                      {item.quantity} {item.unitSnapshot}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs font-semibold text-slate-900">
                      {item.lineTotal.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-[#e5ebe8] pt-3 text-sm font-bold text-slate-900">
              <span>Total Transaksi</span>
              <span className="font-mono">
                {selected.totalAmount.toLocaleString("id-ID")}
              </span>
            </div>

            {selected.status === "COMPLETED" && (
              <form
                onSubmit={handleVoid}
                className="space-y-3 border-t border-[#e5ebe8] pt-4"
              >
                {voidError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                  >
                    {voidError}
                  </div>
                )}
                <div>
                  <label
                    htmlFor="void-reason"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Batalkan / Void Transaksi (Alasan Wajib){" "}
                    <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="void-reason"
                    type="text"
                    required
                    minLength={3}
                    value={voidReason}
                    onChange={(e) => setVoidReason(e.target.value)}
                    placeholder="Mis. Kesalahan input item kasir"
                    className="w-full min-h-[42px] rounded-xl border border-[#d5ded9] px-3 text-sm text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={voiding}
                  className="w-full min-h-[42px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                >
                  {voiding ? "Memproses Void..." : "Konfirmasi Void Transaksi"}
                </button>
              </form>
            )}
          </div>
        )}
      </SlideOverPanel>
    </div>
  );
}
