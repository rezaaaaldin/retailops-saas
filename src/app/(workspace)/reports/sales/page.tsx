"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, Download } from "lucide-react";
import {
  BranchComparisonChart,
  SalesBarChart,
} from "@/components/AnalyticsCharts";

interface SalesReport {
  summary: {
    grossSales: number;
    netSales: number;
    transactionCount: number;
    averageTransactionValue: number;
    unitsSold: number;
  };
  trend: { period: string; netSales: number; transactionCount: number }[];
  branchComparison: {
    locationId: string;
    locationName: string;
    locationCode: string;
    netSales: number;
    transactionCount: number;
    averageTransactionValue: number;
  }[];
}

export default function SalesReportsPage() {
  const [locations, setLocations] = useState<{ id: string; name: string }[]>(
    []
  );
  const [locationId, setLocationId] = useState("");
  const [granularity, setGranularity] = useState<"day" | "week" | "month">(
    "day"
  );
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);

  const buildParams = useCallback(() => {
    const params = new URLSearchParams({ dateFrom, dateTo, granularity });
    if (locationId) params.set("locationId", locationId);
    return params;
  }, [dateFrom, dateTo, granularity, locationId]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/analytics/sales?${buildParams().toString()}`
      );
      if (res.ok) setReport(await res.json());
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetch("/api/locations")
      .then((r) => r.json())
      .then((d) => setLocations(d.locations ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportUrl = `/api/analytics/export?type=sales&${buildParams().toString()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Laporan Penjualan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Analisis penjualan berdasarkan rentang waktu, granularitas, dan
            lokasi.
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

      <search>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadReport();
          }}
          className="flex flex-wrap items-end gap-3 rounded-md border border-slate-200 bg-white p-4"
        >
          <div>
            <label
              htmlFor="sr-from"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Dari
            </label>
            <input
              id="sr-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="min-h-[40px] rounded border border-slate-300 px-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="sr-to"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Sampai
            </label>
            <input
              id="sr-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="min-h-[40px] rounded border border-slate-300 px-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="sr-gran"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Periode
            </label>
            <select
              id="sr-gran"
              value={granularity}
              onChange={(e) =>
                setGranularity(e.target.value as "day" | "week" | "month")
              }
              className="min-h-[40px] rounded border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="day">Harian</option>
              <option value="week">Mingguan</option>
              <option value="month">Bulanan</option>
            </select>
          </div>
          <div className="w-48">
            <label
              htmlFor="sr-loc"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Lokasi
            </label>
            <select
              id="sr-loc"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full min-h-[40px] rounded border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">Semua Lokasi</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="min-h-[40px] rounded bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            Terapkan
          </button>
        </form>
      </search>

      {loading ? (
        <p className="text-sm text-[#5f6c66]">Memuat laporan penjualan...</p>
      ) : (
        report && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  Visualisasi Tren Penjualan
                </h2>
              </div>
              <SalesBarChart data={report.trend} />
            </div>

            {report.branchComparison.length > 0 && (
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Perbandingan Cabang
                </h2>
                <BranchComparisonChart branches={report.branchComparison} />
              </div>
            )}

            <div
              tabIndex={0}
              role="region"
              aria-label="Tabel rincian tren penjualan"
              className="table-region"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Periode
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-2.5 text-right font-medium"
                    >
                      Jumlah Transaksi
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-2.5 text-right font-medium"
                    >
                      Penjualan Bersih
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5ebe8]">
                  {report.trend.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-6 text-center text-[#5f6c66]"
                      >
                        Tidak ada transaksi selesai pada rentang tanggal ini.
                      </td>
                    </tr>
                  ) : (
                    report.trend.map((row) => (
                      <tr key={row.period}>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-800">
                          {row.period}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs">
                          {row.transactionCount}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                          {row.netSales.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
}
