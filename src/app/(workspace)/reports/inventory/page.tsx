"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Download, Layers, Wallet } from "lucide-react";

interface InventoryReportData {
  summary: {
    totalRecords: number;
    totalUnits: number;
    lowStockCount: number;
    estimatedOperationalValue: number | null;
  };
  balances: {
    id: string;
    locationName: string;
    sku: string;
    productName: string;
    quantity: number;
    minStock: number;
    unit: string;
    isLowStock: boolean;
  }[];
  movementSummary: {
    type: string;
    count: number;
    totalQuantityDelta: number;
  }[];
}

export default function InventoryReportsPage() {
  const [locations, setLocations] = useState<{ id: string; name: string }[]>(
    []
  );
  const [locationId, setLocationId] = useState("");
  const [report, setReport] = useState<InventoryReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (locationId) params.set("locationId", locationId);
      const res = await fetch(`/api/analytics/inventory?${params.toString()}`);
      if (res.ok) setReport(await res.json());
    } finally {
      setLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    fetch("/api/locations")
      .then((r) => r.json())
      .then((d) => setLocations(d.locations ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportUrl = `/api/analytics/export?type=inventory${
    locationId ? `&locationId=${encodeURIComponent(locationId)}` : ""
  }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Laporan Persediaan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan saldo fisik stok, peringatan stok rendah, dan rekap
            pergerakan stok.
          </p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Ekspor CSV
        </a>
      </div>

      <div className="flex items-end gap-3 rounded-md border border-slate-200 bg-white p-4">
        <div className="w-56">
          <label
            htmlFor="ir-loc"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Filter Lokasi
          </label>
          <select
            id="ir-loc"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="w-full min-h-[40px] rounded border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Semua Lokasi Diizinkan</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Memuat laporan persediaan...</p>
      ) : (
        report && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-semibold text-[#5f6c66]">
                    Total Unit Fisik
                  </p>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {report.summary.totalUnits.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-semibold text-[#5f6c66]">
                    Item Stok Rendah
                  </p>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {report.summary.lowStockCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-semibold text-[#5f6c66]">
                    Estimasi Nilai Operasional
                  </p>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {report.summary.estimatedOperationalValue !== null
                    ? report.summary.estimatedOperationalValue.toLocaleString(
                        "id-ID"
                      )
                    : "-"}
                </p>
                <p className="mt-1 text-[11px] text-[#5f6c66]">
                  Estimasi rata-rata tertimbang (bukan angka akuntansi
                  definitif).
                </p>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Tabel detail persediaan"
              className="table-region"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Lokasi
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      SKU
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Produk
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-2.5 text-right font-medium"
                    >
                      Saldo
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-2.5 text-right font-medium"
                    >
                      Min.
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.balances.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {b.locationName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {b.sku}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {b.productName}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold">
                        {b.quantity} {b.unit}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600">
                        {b.minStock}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {b.isLowStock ? "Stok Rendah" : "Aman"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      )}
    </div>
  );
}
