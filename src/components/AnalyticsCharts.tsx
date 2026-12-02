"use client";

import { useState } from "react";

interface TrendPoint {
  period: string;
  netSales: number;
  transactionCount: number;
}

function formatCompactCurrency(val: number): string {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}M`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}rb`;
  return String(val);
}

function formatShortPeriod(period: string): string {
  // YYYY-MM -> Month short name
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [y, m] = period.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString("id-ID", { month: "short" });
  }
  // YYYY-MM-DD -> DD/MM
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
    return `${period.slice(8, 10)}/${period.slice(5, 7)}`;
  }
  return period;
}

export function SalesBarChart({ data }: { data: TrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#d5ded9] bg-[#f8faf9] text-sm text-[#5f6c66]">
        Belum ada transaksi selesai pada periode ini.
      </div>
    );
  }

  const visible = data.slice(-12);
  const maxVal = Math.max(...visible.map((d) => d.netSales), 1);
  const peakIdx = visible.reduce(
    (best, cur, idx) => (cur.netSales > visible[best].netSales ? idx : best),
    0
  );
  const activeIdx = hoveredIdx !== null ? hoveredIdx : peakIdx;
  const activePoint = visible[activeIdx];

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) =>
    formatCompactCurrency(Math.round(maxVal * ratio))
  );

  return (
    <div className="space-y-3">
      {/* Active point summary pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f6f4] px-3.5 py-2 text-xs">
        <span className="font-medium text-[#5f6c66]">
          Periode:{" "}
          <span className="font-semibold text-slate-900">
            {activePoint.period}
          </span>
        </span>
        <div className="flex items-center gap-3">
          <span className="font-mono font-semibold text-[#0d7a4e]">
            {activePoint.netSales.toLocaleString("id-ID")}
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 font-medium text-slate-700 shadow-2xs">
            {activePoint.transactionCount} transaksi
          </span>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        {/* Y-Axis */}
        <div className="flex h-52 flex-col justify-between pb-6 text-right font-mono text-[11px] text-[#5f6c66]">
          {yTicks.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>

        {/* Bars */}
        <div className="relative flex flex-1 flex-col">
          <div className="relative flex h-46 items-end gap-1.5 border-b border-[#e5ebe8] px-1 sm:gap-2.5">
            {visible.map((point, idx) => {
              const heightPct = Math.max(
                6,
                Math.round((point.netSales / maxVal) * 100)
              );
              const isHighlighted = idx === activeIdx;
              return (
                <button
                  key={point.period}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  aria-label={`${point.period}: ${point.netSales.toLocaleString("id-ID")} (${point.transactionCount} transaksi)`}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                >
                  <div
                    className={`w-full max-w-[38px] rounded-t-xl transition-all duration-200 ${
                      isHighlighted
                        ? "bg-gradient-to-t from-[#0d7a4e] to-[#16a368] shadow-sm"
                        : "bg-[#d5ebe0] group-hover:bg-[#9fd4ba]"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </button>
              );
            })}
          </div>

          {/* X-Axis labels */}
          <div className="flex gap-1.5 px-1 pt-2 sm:gap-2.5">
            {visible.map((point, idx) => (
              <span
                key={point.period}
                className={`flex-1 truncate text-center text-[11px] ${
                  idx === activeIdx
                    ? "font-semibold text-[#0d7a4e]"
                    : "text-[#5f6c66]"
                }`}
              >
                {formatShortPeriod(point.period)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RevenueAreaSparkline({ data }: { data: TrendPoint[] }) {
  if (data.length < 2) {
    return (
      <div className="flex h-20 items-center justify-center rounded-xl bg-[#f3f6f4] text-xs text-[#5f6c66]">
        Perlu minimal 2 periode untuk grafik tren
      </div>
    );
  }

  const values = data.slice(-12).map((d) => d.netSales);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(1, max - min);

  const width = 280;
  const height = 76;
  const padY = 8;

  const coords = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - padY - ((v - min) / range) * (height - padY * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-20 w-full overflow-visible"
      role="img"
      aria-label="Grafik tren penjualan"
    >
      <defs>
        <linearGradient id="retailops-area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d7a4e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#0d7a4e" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#retailops-area-grad)" />
      <path
        d={linePath}
        fill="none"
        stroke="#0d7a4e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {coords.length > 0 && (
        <circle
          cx={coords[coords.length - 1].x}
          cy={coords[coords.length - 1].y}
          r="3.5"
          fill="#0d7a4e"
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

export function BranchComparisonChart({
  branches,
}: {
  branches: {
    locationId: string;
    locationName: string;
    locationCode: string;
    netSales: number;
    transactionCount: number;
  }[];
}) {
  if (branches.length === 0) return null;
  const maxSales = Math.max(...branches.map((b) => b.netSales), 1);

  return (
    <div className="space-y-3">
      {branches.map((b, i) => {
        const pct = Math.max(6, Math.round((b.netSales / maxSales) * 100));
        return (
          <div key={b.locationId} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">
                {b.locationName}{" "}
                <span className="font-mono font-normal text-[#5f6c66]">
                  ({b.locationCode})
                </span>
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {b.netSales.toLocaleString("id-ID")} •{" "}
                <span className="font-normal text-[#5f6c66]">
                  {b.transactionCount} trx
                </span>
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#eef3f0]">
              <div
                className={`h-full rounded-full ${
                  i === 0 ? "bg-[#0d7a4e]" : "bg-[#5aa886]"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
