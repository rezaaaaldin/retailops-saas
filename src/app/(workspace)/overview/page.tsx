"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  Calendar,
  Download,
  Package,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  BranchComparisonChart,
  RevenueAreaSparkline,
  SalesBarChart,
} from "@/components/AnalyticsCharts";

interface SalesAnalyticsData {
  range: { dateFrom: string; dateTo: string; granularity: string };
  summary: {
    grossSales: number;
    netSales: number;
    transactionCount: number;
    averageTransactionValue: number;
    unitsSold: number;
    netSalesDeltaPct: number | null;
    transactionCountDeltaPct: number | null;
  };
  trend: { period: string; netSales: number; transactionCount: number }[];
  topProducts: {
    productId: string;
    sku: string;
    name: string;
    unitsSold: number;
    netSales: number;
  }[];
  branchComparison: {
    locationId: string;
    locationName: string;
    locationCode: string;
    netSales: number;
    transactionCount: number;
    averageTransactionValue: number;
    unitsSold: number;
  }[];
}

interface InventoryAnalyticsData {
  summary: {
    totalRecords: number;
    totalUnits: number;
    lowStockCount: number;
    estimatedOperationalValue: number | null;
  };
  lowStockItems: {
    id: string;
    locationName: string;
    sku: string;
    productName: string;
    quantity: number;
    minStock: number;
    unit: string;
  }[];
}

interface RecentSaleRow {
  id: string;
  transactionNumber: string;
  status: "COMPLETED" | "VOIDED";
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
  location: { name: string };
}

interface LocationOption {
  id: string;
  name: string;
}

function getDateOffsetIso(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export default function OverviewPage() {
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [locationId, setLocationId] = useState("");
  const [preset, setPreset] = useState<"30d" | "90d" | "12m">("12m");
  const [granularity, setGranularity] = useState<"day" | "week" | "month">(
    "month"
  );
  const [dateFrom, setDateFrom] = useState(() => getDateOffsetIso(364));
  const [dateTo, setDateTo] = useState(() => getDateOffsetIso(0));

  const [salesData, setSalesData] = useState<SalesAnalyticsData | null>(null);
  const [invData, setInvData] = useState<InventoryAnalyticsData | null>(null);
  const [recentSales, setRecentSales] = useState<RecentSaleRow[]>([]);
  const [userMeta, setUserMeta] = useState<{
    userName: string;
    tenantName: string;
    role: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ dateFrom, dateTo, granularity });
      const recentParams = new URLSearchParams({ pageSize: "5" });
      if (locationId) {
        params.set("locationId", locationId);
        recentParams.set("locationId", locationId);
      }

      const [sRes, iRes, rRes] = await Promise.all([
        fetch(`/api/analytics/sales?${params.toString()}`),
        fetch(`/api/analytics/inventory?${params.toString()}`),
        fetch(`/api/sales?${recentParams.toString()}`),
      ]);

      if (sRes.status === 403) {
        setError("Akun Anda tidak memiliki izin melihat ringkasan analitik.");
        return;
      }

      const [sJson, iJson, rJson] = await Promise.all([
        sRes.json(),
        iRes.json(),
        rRes.json(),
      ]);
      if (sRes.ok) setSalesData(sJson);
      if (iRes.ok) setInvData(iJson);
      if (rRes.ok) setRecentSales(rJson.items ?? []);
    } catch {
      setError("Gagal memuat data ringkasan bisnis.");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, granularity, locationId]);

  useEffect(() => {
    Promise.all([
      fetch("/api/locations").then((r) => r.json()),
      fetch("/api/company").then((r) => r.json()),
    ])
      .then(([locData, compData]) => {
        setLocations(locData.locations ?? []);
        if (compData?.context) {
          setUserMeta({
            userName: compData.context.userName,
            tenantName: compData.context.tenantName,
            role: compData.context.role,
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function applyPreset(nextPreset: "30d" | "90d" | "12m") {
    setPreset(nextPreset);
    setDateTo(getDateOffsetIso(0));
    if (nextPreset === "30d") {
      setDateFrom(getDateOffsetIso(29));
      setGranularity("day");
    } else if (nextPreset === "90d") {
      setDateFrom(getDateOffsetIso(89));
      setGranularity("week");
    } else {
      setDateFrom(getDateOffsetIso(364));
      setGranularity("month");
    }
  }

  const exportUrl = `/api/analytics/export?type=sales&dateFrom=${encodeURIComponent(
    dateFrom
  )}&dateTo=${encodeURIComponent(dateTo)}&granularity=${granularity}${
    locationId ? `&locationId=${encodeURIComponent(locationId)}` : ""
  }`;

  const maxTopProductSales =
    salesData && salesData.topProducts.length > 0
      ? Math.max(...salesData.topProducts.map((p) => p.netSales), 1)
      : 1;

  return (
    <div className="space-y-6">
      {/* Hero Welcome Greeting (UIexample2.jpg editorial style) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-normal tracking-tight text-slate-900 sm:text-3xl">
            Selamat Datang,{" "}
            <span className="font-semibold text-[#5f6c66]">
              {userMeta
                ? userMeta.userName.replace(/\s*\([^)]*\)\s*/g, "").trim()
                : "Tim Operasional"}
            </span>
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#5f6c66]">
            {userMeta && (
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#0d7a4e] border border-[#dce7e2]">
                {userMeta.tenantName} • {userMeta.role}
              </span>
            )}
            <span>
              Ringkasan performa penjualan, stok, dan cabang secara real-time.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#e5ebe8] bg-white p-1">
            {(
              [
                { id: "30d", label: "30 Hari" },
                { id: "90d", label: "90 Hari" },
                { id: "12m", label: "12 Bulan" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyPreset(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  preset === item.id
                    ? "bg-[#0d7a4e] text-white"
                    : "text-[#5f6c66] hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {locations.length > 1 && (
            <select
              aria-label="Filter lokasi"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="min-h-[38px] rounded-xl border border-[#e5ebe8] bg-white px-3 text-xs font-medium text-slate-800"
            >
              <option value="">Semua Cabang</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          )}

          <a
            href={exportUrl}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </a>
        </div>
      </div>

      {/* Date Filter Bar */}
      <search>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadDashboard();
          }}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e5ebe8] bg-white px-4 py-3"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-[#5f6c66]">
            <Calendar className="h-4 w-4 text-[#0d7a4e]" aria-hidden="true" />
            <span>Rentang:</span>
          </div>
          <input
            aria-label="Dari tanggal"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-[#e5ebe8] bg-[#f8faf9] px-2.5 py-1.5 text-xs text-slate-900"
          />
          <span className="text-xs text-[#5f6c66]">&ndash;</span>
          <input
            aria-label="Sampai tanggal"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-[#e5ebe8] bg-[#f8faf9] px-2.5 py-1.5 text-xs text-slate-900"
          />
          <button
            type="submit"
            className="rounded-lg border border-[#e5ebe8] bg-[#f3f6f4] px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-[#e6f4ee] hover:text-[#0d7a4e]"
          >
            Terapkan
          </button>
        </form>
      </search>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#e5ebe8] bg-white p-8 text-center text-sm text-[#5f6c66]">
          Memuat data dashboard dan grafik...
        </div>
      ) : (
        salesData && (
          <>
            {/* Top KPI Cards */}
            <section
              aria-labelledby="kpi-heading"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <h2 id="kpi-heading" className="sr-only">
                Metrik utama penjualan dan persediaan
              </h2>

              {/* KPI 1: Net Sales */}
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                      <Wallet className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-[#5f6c66]">
                      Penjualan Bersih
                    </span>
                  </div>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {salesData.summary.netSales.toLocaleString("id-ID")}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {salesData.summary.netSalesDeltaPct !== null ? (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        salesData.summary.netSalesDeltaPct >= 0
                          ? "bg-[#e6f4ee] text-[#0d7a4e]"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {salesData.summary.netSalesDeltaPct >= 0 ? (
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                      )}
                      {salesData.summary.netSalesDeltaPct >= 0 ? "+" : ""}
                      {salesData.summary.netSalesDeltaPct}%
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#f3f6f4] px-2 py-0.5 text-[11px] font-medium text-[#5f6c66]">
                      Periode aktif
                    </span>
                  )}
                  <span className="text-[11px] text-[#5f6c66]">
                    vs periode lalu
                  </span>
                </div>
              </div>

              {/* KPI 2: Transaction Count */}
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                    <Receipt className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-semibold text-[#5f6c66]">
                    Transaksi Selesai
                  </span>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {salesData.summary.transactionCount.toLocaleString("id-ID")}
                </p>
                <p className="mt-2 text-xs text-[#5f6c66]">
                  <span className="font-semibold text-slate-800">
                    {salesData.summary.unitsSold.toLocaleString("id-ID")}
                  </span>{" "}
                  unit produk terjual
                </p>
              </div>

              {/* KPI 3: ATV */}
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-semibold text-[#5f6c66]">
                    Rata-rata Transaksi
                  </span>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {salesData.summary.averageTransactionValue.toLocaleString(
                    "id-ID"
                  )}
                </p>
                <p className="mt-2 text-xs text-[#5f6c66]">
                  Average Transaction Value (ATV)
                </p>
              </div>

              {/* KPI 4: Inventory & Low Stock */}
              <div className="rounded-2xl border border-[#e5ebe8] bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      (invData?.summary.lowStockCount ?? 0) > 0
                        ? "bg-amber-50 text-amber-700"
                        : "bg-[#e6f4ee] text-[#0d7a4e]"
                    }`}
                  >
                    {(invData?.summary.lowStockCount ?? 0) > 0 ? (
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Package className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#5f6c66]">
                    Stok & Peringatan
                  </span>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
                  {invData?.summary.totalUnits.toLocaleString("id-ID") ?? 0}{" "}
                  <span className="text-sm font-normal text-[#5f6c66]">
                    unit
                  </span>
                </p>
                <p className="mt-2 text-xs">
                  <Link
                    href="/inventory/stock"
                    className={`font-semibold underline underline-offset-2 ${
                      (invData?.summary.lowStockCount ?? 0) > 0
                        ? "text-amber-700"
                        : "text-[#0d7a4e]"
                    }`}
                  >
                    {invData?.summary.lowStockCount ?? 0} item stok rendah
                  </Link>
                </p>
              </div>
            </section>

            {/* Main Charts Row */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Bar Chart (7 cols) */}
              <section
                aria-labelledby="trend-heading"
                className="rounded-2xl border border-[#e5ebe8] bg-white p-5 lg:col-span-7"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                      <BarChart3 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2
                        id="trend-heading"
                        className="text-base font-semibold text-slate-900"
                      >
                        Grafik Tren Penjualan
                      </h2>
                      <p className="text-xs text-[#5f6c66]">
                        Arahkan kursor atau fokus ke batang untuk detail
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex rounded-xl border border-[#e5ebe8] bg-[#f3f6f4] p-1">
                    {(
                      [
                        { id: "day", label: "Harian" },
                        { id: "week", label: "Mingguan" },
                        { id: "month", label: "Bulanan" },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGranularity(g.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                          granularity === g.id
                            ? "bg-[#0d7a4e] text-white"
                            : "text-[#5f6c66] hover:text-slate-900"
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <SalesBarChart data={salesData.trend} />
              </section>

              {/* Right Column: Area Sparkline + Top Products (5 cols) */}
              <div className="space-y-5 lg:col-span-5">
                <section
                  aria-labelledby="sparkline-heading"
                  className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2
                        id="sparkline-heading"
                        className="text-sm font-semibold text-slate-900"
                      >
                        Kurva Pertumbuhan Penjualan
                      </h2>
                      <p className="text-xs text-[#5f6c66]">
                        Penjualan Kotor:{" "}
                        <span className="font-mono font-medium text-slate-800">
                          {salesData.summary.grossSales.toLocaleString("id-ID")}
                        </span>
                      </p>
                    </div>
                    <Link
                      href="/sales/new"
                      className="inline-flex items-center gap-1 rounded-xl bg-[#e6f4ee] px-3 py-1.5 text-xs font-semibold text-[#0d7a4e] hover:bg-[#d2ece1]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Kasir
                    </Link>
                  </div>
                  <div className="mt-3">
                    <RevenueAreaSparkline data={salesData.trend} />
                  </div>
                </section>

                <section
                  aria-labelledby="top-products-heading"
                  className="rounded-2xl border border-[#e5ebe8] bg-white p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                        <Package className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h2
                        id="top-products-heading"
                        className="text-base font-semibold text-slate-900"
                      >
                        Produk Terlaris
                      </h2>
                    </div>
                    <Link
                      href="/catalog/products"
                      className="text-xs font-medium text-[#0d7a4e] hover:underline"
                    >
                      Katalog &rarr;
                    </Link>
                  </div>

                  {salesData.topProducts.length === 0 ? (
                    <p className="text-sm text-[#5f6c66]">
                      Belum ada data produk terjual.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {salesData.topProducts.slice(0, 5).map((p, idx) => {
                        const pct = Math.max(
                          8,
                          Math.round((p.netSales / maxTopProductSales) * 100)
                        );
                        return (
                          <li key={p.productId} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="truncate font-medium text-slate-900">
                                <span className="mr-1.5 font-mono text-[#5f6c66]">
                                  #{idx + 1}
                                </span>
                                {p.name}
                              </span>
                              <span className="shrink-0 font-mono font-semibold text-slate-900">
                                {p.netSales.toLocaleString("id-ID")}{" "}
                                <span className="font-normal text-[#5f6c66]">
                                  ({p.unitsSold})
                                </span>
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#eef3f0]">
                              <div
                                className="h-full rounded-full bg-[#0d7a4e]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>
            </div>

            {/* Multi-branch Comparison (Only if multi-branch) */}
            {salesData.branchComparison.length > 0 && (
              <section
                aria-labelledby="branch-comp-heading"
                className="rounded-2xl border border-[#e5ebe8] bg-white p-5 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="branch-comp-heading"
                      className="text-base font-semibold text-slate-900"
                    >
                      Perbandingan Performa Cabang
                    </h2>
                    <p className="text-xs text-[#5f6c66]">
                      Kontribusi penjualan bersih dan rata-rata nilai transaksi
                      antar cabang
                    </p>
                  </div>
                </div>

                <BranchComparisonChart branches={salesData.branchComparison} />

                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="branch-comp-heading"
                  className="table-region"
                >
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
                      <tr>
                        <th scope="col" className="px-4 py-2.5 font-medium">
                          Cabang
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-right font-medium"
                        >
                          Transaksi
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-right font-medium"
                        >
                          Unit Terjual
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-right font-medium"
                        >
                          ATV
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
                      {salesData.branchComparison.map((b) => (
                        <tr key={b.locationId}>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {b.locationName} ({b.locationCode})
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs">
                            {b.transactionCount}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs">
                            {b.unitsSold}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs">
                            {b.averageTransactionValue.toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                            {b.netSales.toLocaleString("id-ID")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Bottom Row: Recent Transactions & Low Stock Alerts */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section
                aria-labelledby="recent-sales-heading"
                className="rounded-2xl border border-[#e5ebe8] bg-white p-5 lg:col-span-7"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#0d7a4e]">
                      <Receipt className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h2
                      id="recent-sales-heading"
                      className="text-base font-semibold text-slate-900"
                    >
                      Transaksi Terbaru
                    </h2>
                  </div>
                  <Link
                    href="/sales/history"
                    className="text-xs font-medium text-[#0d7a4e] hover:underline"
                  >
                    Semua Riwayat &rarr;
                  </Link>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="recent-sales-heading"
                  className="table-region"
                >
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-[#e5ebe8] bg-[#f8faf9] text-xs uppercase text-[#5f6c66]">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-medium">
                          No. Transaksi
                        </th>
                        <th scope="col" className="px-3 py-2 font-medium">
                          Lokasi
                        </th>
                        <th
                          scope="col"
                          className="px-3 py-2 text-right font-medium"
                        >
                          Total
                        </th>
                        <th scope="col" className="px-3 py-2 font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ebe8]">
                      {recentSales.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-3 py-4 text-center text-xs text-[#5f6c66]"
                          >
                            Belum ada transaksi.
                          </td>
                        </tr>
                      ) : (
                        recentSales.map((s) => (
                          <tr key={s.id}>
                            <td className="px-3 py-2.5 font-mono text-xs font-medium text-slate-900">
                              {s.transactionNumber}
                            </td>
                            <td className="px-3 py-2.5 text-xs text-[#5f6c66]">
                              {s.location.name}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-slate-900">
                              {s.totalAmount.toLocaleString("id-ID")}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  s.status === "COMPLETED"
                                    ? "bg-[#e6f4ee] text-[#0d7a4e]"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {s.status === "COMPLETED" ? "Selesai" : "Void"}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section
                aria-labelledby="low-stock-heading"
                className="rounded-2xl border border-[#e5ebe8] bg-white p-5 lg:col-span-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h2
                      id="low-stock-heading"
                      className="text-base font-semibold text-slate-900"
                    >
                      Peringatan Stok Rendah
                    </h2>
                  </div>
                  <Link
                    href="/inventory/stock"
                    className="text-xs font-medium text-[#0d7a4e] hover:underline"
                  >
                    Kelola Stok &rarr;
                  </Link>
                </div>

                {!invData || invData.lowStockItems.length === 0 ? (
                  <div className="rounded-xl bg-[#f3f6f4] p-4 text-xs text-[#5f6c66]">
                    Seluruh produk saat ini berada di atas batas minimum stok.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#e5ebe8] text-sm">
                    {invData.lowStockItems.slice(0, 6).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between py-2.5"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-[#5f6c66]">
                            {item.locationName} • {item.sku}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                          {item.quantity} / {item.minStock} {item.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )
      )}
    </div>
  );
}
