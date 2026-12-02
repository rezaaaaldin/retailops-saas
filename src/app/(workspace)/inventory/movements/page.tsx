"use client";

import { useCallback, useEffect, useState } from "react";

interface MovementRow {
  id: string;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  reason: string | null;
  createdAt: string;
  location: { id: string; name: string };
  product: { id: string; sku: string; name: string; unit: string };
  supplier: { id: string; name: string } | null;
  actor: { id: string; name: string; email: string } | null;
}

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/inventory/movements?page=${page}&pageSize=25`
      );
      const data = await res.json();
      if (res.ok) {
        setMovements(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">
          Riwayat Pergerakan Stok
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ledger audit seluruh mutasi stok masuk, keluar, penyesuaian,
          penjualan, dan transfer ({total} catatan).
        </p>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Tabel riwayat pergerakan stok"
        className="table-region"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Waktu
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Lokasi
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Produk
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Jenis
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Perubahan
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Saldo Akhir
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Keterangan / Aktor
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-4 text-slate-500">
                  Memuat riwayat pergerakan...
                </td>
              </tr>
            ) : movements.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                  Belum ada pergerakan stok tercatat.
                </td>
              </tr>
            ) : (
              movements.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                    {new Date(m.createdAt).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-700">
                    {m.location.name}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-medium text-slate-900">
                      {m.product.name}
                    </span>
                    <span className="ml-1.5 font-mono text-xs text-slate-500">
                      {m.product.sku}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-800">
                    {m.type}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono text-sm font-semibold ${
                      m.quantityDelta > 0
                        ? "text-emerald-700"
                        : "text-red-700"
                    }`}
                  >
                    {m.quantityDelta > 0
                      ? `+${m.quantityDelta}`
                      : m.quantityDelta}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-sm text-slate-900">
                    {m.balanceAfter} {m.product.unit}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">
                    <p>{m.reason || (m.supplier ? `Dari ${m.supplier.name}` : "-")}</p>
                    <p className="text-[11px] text-slate-500">
                      Oleh: {m.actor?.name ?? "Sistem"}
                    </p>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-600">
        <span>
          Halaman {page} dari {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>
  );
}
