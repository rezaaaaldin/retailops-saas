"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  ClipboardList,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Repeat,
  Settings,
  ShoppingCart,
  Store,
  Tags,
  Truck,
  X,
} from "lucide-react";
import type { TenantContext } from "@/core/rbac/permissions";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  visible: boolean;
  matchPrefix?: string;
}

function ExpandableRailLink({
  href,
  label,
  icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
}) {
  return (
    <div className="relative h-10 w-10">
      <Link
        href={href}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={`group absolute top-0 left-0 flex h-10 w-max max-w-[40px] items-center overflow-hidden rounded-full transition-[max-width,background-color,box-shadow,border-color] duration-200 ease-out hover:z-40 hover:max-w-[220px] focus-visible:z-40 focus-visible:max-w-[220px] ${
          active
            ? "bg-[#0d7a4e] text-white shadow-xs hover:shadow-md"
            : "border border-transparent bg-transparent text-slate-500 hover:border-[#cde4d8] hover:bg-[#e6f4ee] hover:text-[#0d7a4e] hover:shadow-md"
        }`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center">
          {icon}
        </span>
        <span className="whitespace-nowrap pr-4 text-xs font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          {label}
        </span>
      </Link>
    </div>
  );
}

export function AppShell({
  ctx,
  children,
}: {
  ctx: TenantContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerId = useId();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isOwnerOrAdmin = ctx.role === "OWNER" || ctx.role === "ADMIN";
  const canManageCatalog =
    ctx.role === "OWNER" || ctx.permissions.canManageCatalog;
  const canManageInventory =
    ctx.role === "OWNER" || ctx.permissions.canManageInventory;
  const canCreateSale = ctx.role === "OWNER" || ctx.permissions.canCreateSale;
  const canViewReports =
    ctx.role === "OWNER" || ctx.permissions.canViewReports;

  // 3 Main Menus for Top Pill Navbar (UIexample2.jpg style)
  // 3 Main Menus for Top Pill Navbar (UIexample2.jpg)
  const topNavItems: NavItem[] = [
    {
      href: "/overview",
      label: "Dashboard",
      icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canViewReports,
    },
    {
      href: "/reports/sales",
      label: "Laporan Penjualan",
      icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canViewReports,
    },
    {
      href: "/reports/inventory",
      label: "Laporan Persediaan",
      icon: <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canViewReports,
    },
  ].filter((i) => i.visible);

  // Left Floating Icon Rail — Operational Pod
  const operationalItems: NavItem[] = [
  // Operational Pod 1: Transaksi & Persediaan (4–5 items)
  const opsPrimaryItems: NavItem[] = [
    {
      href: "/sales/new",
      label: "Penjualan Baru",
      icon: <ShoppingCart className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canCreateSale,
    },
    {
      href: "/sales/history",
      label: "Riwayat Transaksi",
      icon: <Receipt className="h-4 w-4" aria-hidden="true" />,
      visible: true,
    },
    {
      href: "/inventory/stock",
      label: "Stok Persediaan",
      icon: <Layers className="h-4 w-4" aria-hidden="true" />,
      visible: true,
    },
    {
      href: "/inventory/movements",
      label: "Pergerakan Stok",
      icon: <ClipboardList className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canManageInventory,
    },
    {
      href: "/inventory/transfers",
      label: "Transfer Cabang",
      icon: <Repeat className="h-4 w-4" aria-hidden="true" />,
      visible: ctx.isMultiBranch && (isOwnerOrAdmin || canManageInventory),
    },
  ].filter((i) => i.visible);

  // Operational Pod 2: Katalog & Partner (3 items)
  const opsCatalogItems: NavItem[] = [
    {
      href: "/catalog/products",
      label: "Produk",
      icon: <Package className="h-4 w-4" aria-hidden="true" />,
      visible: true,
    },
    {
      href: "/catalog/categories",
      label: "Kategori",
      icon: <Tags className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canManageCatalog,
    },
    {
      href: "/catalog/suppliers",
      label: "Supplier",
      icon: <Truck className="h-4 w-4" aria-hidden="true" />,
      visible: isOwnerOrAdmin || canManageCatalog,
    },
  ].filter((i) => i.visible);

  // Unified Settings Item
  const allOperationalItems = [...opsPrimaryItems, ...opsCatalogItems];
  const showSettings = isOwnerOrAdmin;
  const isSettingsActive = pathname.startsWith("/settings");

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    const handleClose = () => setDrawerOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  function openDrawer() {
    drawerRef.current?.showModal();
    setDrawerOpen(true);
  }

  function closeDrawer() {
    drawerRef.current?.close();
    setDrawerOpen(false);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initials = ctx.userName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isActive = (item: NavItem) =>
    item.matchPrefix
      ? pathname.startsWith(item.matchPrefix)
      : pathname === item.href;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#eef2f0]">
      {/* Top Floating White Pill Header (Fixed, does not scroll with main content) */}
    <div className="flex h-screen flex-col overflow-hidden bg-[#f5f6f7]">
      {/* Top Floating White Pill Header (Fixed) */}
      <div className="shrink-0 px-3 pt-3 sm:px-5 sm:pt-4">
        <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 rounded-full border border-[#e2e8e5] bg-white px-4 py-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:px-6">
        <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 rounded-full border border-[#e8ecef] bg-white px-4 py-2.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)] sm:px-6">
          {/* Left: Mobile Trigger + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              className="rounded-full border border-[#e5ebe8] p-2 text-slate-700 hover:bg-[#f3f6f4] md:hidden"
              className="rounded-full border border-[#e8ecef] p-2 text-slate-700 hover:bg-[#f5f6f7] md:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link href="/overview" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0d7a4e] text-white shadow-xs">
                <Store className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-slate-900">
                    RetailOps
                  </span>
                  {ctx.isDemo && (
                    <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800 border border-amber-200">
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                      Demo
                    </span>
                  )}
                </div>
                <p className="hidden text-[11px] font-medium text-[#5f6c66] sm:block">
                <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                  {ctx.tenantName}
                </p>
              </div>
            </Link>
          </div>

          {/* Center: 3 Main Menus Pill Track (UIexample2.jpg style) */}
          {/* Center: 3 Main Menus Pill Track */}
          {topNavItems.length > 0 && (
            <nav
              aria-label="Menu utama"
              className="hidden items-center gap-1 rounded-full bg-[#f3f6f4] p-1 md:flex"
              className="hidden items-center gap-1 rounded-full bg-[#f5f6f7] p-1 md:flex"
            >
              {topNavItems.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-[#5f6c66] hover:text-slate-900"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right: Quick Action + Workspace Switch + User Avatar */}
          <div className="flex items-center gap-2">
            {(isOwnerOrAdmin || canCreateSale) && (
              <Link
                href="/sales/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0d7a4e] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0a633f]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Penjualan Baru</span>
              </Link>
            )}

            <Link
              href="/workspaces"
              title="Ganti Workspace"
              aria-label="Ganti Workspace"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#e5ebe8] bg-[#f8faf9] text-slate-600 transition-colors hover:border-[#0d7a4e] hover:text-[#0d7a4e] sm:flex"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#e8ecef] bg-[#f8f9fa] text-slate-600 transition-colors hover:border-[#0d7a4e] hover:text-[#0d7a4e] sm:flex"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div
              title={`${ctx.userName} (${ctx.role})`}
              className="flex items-center gap-2 rounded-full border border-[#e5ebe8] bg-[#f8faf9] py-1 pr-3 pl-1"
              className="flex items-center gap-2 rounded-full border border-[#e8ecef] bg-[#f8f9fa] py-1 pr-3 pl-1"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0d7a4e] text-[11px] font-bold text-white">
                {initials || "U"}
              </div>
              <span className="hidden max-w-[110px] truncate text-xs font-semibold text-slate-800 lg:inline">
                {ctx.userName.split(" ")[0]}
              </span>
            </div>
          </div>
        </header>
      </div>

      {/* Body Area: Fixed Floating Left Icon-Rail + Independent Scrollable Main Content */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 gap-4 px-3 pt-4 pb-3 sm:px-5">
        {/* Left Floating Icon Rail (Desktop) — Independent from Main Scroll */}
      {/* Body Area: Proportional Tight Gap between Left Rail & Full-Width Main Content */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 gap-4 px-3 pt-4 pb-3 sm:gap-5 sm:px-5">
        {/* Left Floating Icon Rail (3 Pods like UIexample2.jpg) — Fixed, Separate Scroll */}
        <aside
          aria-label="Menu operasional dan pengaturan"
          className="relative z-20 hidden shrink-0 flex-col justify-between py-1 md:flex"
          className="relative z-30 hidden shrink-0 flex-col justify-between py-0.5 md:flex"
        >
          {/* Operational Pod */}
          <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#e2e8e5] bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            {operationalItems.map((item) => {
              const active = isActive(item);
              return (
                <Link
          <div className="flex flex-col gap-3">
            {/* Pod 1: Transaksi & Persediaan (4-5 items) */}
            <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#e8ecef] bg-white p-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
              {opsPrimaryItems.map((item) => (
                <ExpandableRailLink
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className="group relative flex items-center"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                      active
                        ? "bg-[#0d7a4e] text-white shadow-xs"
                        : "text-slate-500 hover:bg-[#e6f4ee] hover:text-[#0d7a4e]"
                    }`}
                  >
                    {item.icon}
                  </span>
                  {/* Hover-extending pill label to the right */}
                  <span className="pointer-events-none absolute left-12 z-30 origin-left scale-x-90 whitespace-nowrap rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-md transition-all duration-150 group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100">
                    {item.label}
                  </span>
                </Link>
              );
            })}
                  label={item.label}
                  icon={item.icon}
                  active={isActive(item)}
                />
              ))}
            </div>

            {/* Pod 2: Katalog & Supplier (3 items) */}
            {opsCatalogItems.length > 0 && (
              <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#e8ecef] bg-white p-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
                {opsCatalogItems.map((item) => (
                  <ExpandableRailLink
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={item.icon}
                    active={isActive(item)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Bottom Settings & Logout Pod */}
          <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#e2e8e5] bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          {/* Pod 3: Pengaturan & Keluar */}
          <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#e8ecef] bg-white p-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
            {showSettings && (
              <Link
              <ExpandableRailLink
                href="/settings"
                aria-label="Pengaturan"
                aria-current={isSettingsActive ? "page" : undefined}
                className="group relative flex items-center"
                label="Pengaturan"
                icon={<Settings className="h-4 w-4" aria-hidden="true" />}
                active={isSettingsActive}
              />
            )}

            <div className="relative h-10 w-10">
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar"
                className="group absolute top-0 left-0 flex h-10 w-max max-w-[40px] items-center overflow-hidden rounded-full border border-transparent bg-transparent text-slate-500 transition-[max-width,background-color,box-shadow,border-color] duration-200 ease-out hover:z-40 hover:max-w-[160px] hover:border-red-200 hover:bg-red-50 hover:text-red-700 hover:shadow-md focus-visible:z-40 focus-visible:max-w-[160px]"
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    isSettingsActive
                      ? "bg-[#0d7a4e] text-white shadow-xs"
                      : "text-slate-500 hover:bg-[#e6f4ee] hover:text-[#0d7a4e]"
                  }`}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                <span className="flex h-10 w-10 shrink-0 items-center justify-center">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="pointer-events-none absolute left-12 z-30 origin-left scale-x-90 whitespace-nowrap rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-md transition-all duration-150 group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100">
                  Pengaturan
                <span className="whitespace-nowrap pr-4 text-xs font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                  Keluar
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="group relative flex items-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700">
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="pointer-events-none absolute left-12 z-30 origin-left scale-x-90 whitespace-nowrap rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-md transition-all duration-150 group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100">
                Keluar
              </span>
            </button>
              </button>
            </div>
          </div>
        </aside>

        {/* Independent Scrollable Main Content Container */}
        {/* Independent Scrollable Main Content — Full Proportional Width */}
        <main className="min-w-0 flex-1 overflow-y-auto pr-1 pb-8">
          <div className="mx-auto max-w-6xl">{children}</div>
          <div className="w-full">{children}</div>
        </main>
      </div>

      {/* Mobile Drawer using native <dialog> */}
      <dialog
        ref={drawerRef}
        id={drawerId}
        className="mobile-drawer md:hidden"
        aria-label="Menu navigasi"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
      >
        <div className="flex h-full w-72 max-w-[85vw] flex-col justify-between bg-white shadow-2xl">
          <div className="overflow-y-auto p-4">
            <div className="mb-4 flex items-center justify-between border-b border-[#e5ebe8] pb-3">
            <div className="mb-4 flex items-center justify-between border-b border-[#e8ecef] pb-3">
              <span className="text-sm font-bold text-slate-900">
                {ctx.tenantName}
              </span>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Tutup menu"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-[#f3f6f4]"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-[#f5f6f7]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {topNavItems.length > 0 && (
              <div className="mb-4 space-y-1">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Menu Utama
                </p>
                {topNavItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeDrawer}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                      isActive(item)
                        ? "bg-[#e6f4ee] text-[#0d7a4e]"
                        : "text-slate-700 hover:bg-[#f3f6f4]"
                        : "text-slate-700 hover:bg-[#f5f6f7]"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            )}

            <div className="mb-4 space-y-1">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Operasional
              </p>
              {operationalItems.map((item) => (
              {allOperationalItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeDrawer}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                    isActive(item)
                      ? "bg-[#e6f4ee] text-[#0d7a4e]"
                      : "text-slate-700 hover:bg-[#f3f6f4]"
                      : "text-slate-700 hover:bg-[#f5f6f7]"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>

            {showSettings && (
              <div className="space-y-1">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Sistem
                </p>
                <Link
                  href="/settings"
                  onClick={closeDrawer}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                    isSettingsActive
                      ? "bg-[#e6f4ee] text-[#0d7a4e]"
                      : "text-slate-700 hover:bg-[#f3f6f4]"
                      : "text-slate-700 hover:bg-[#f5f6f7]"
                  }`}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  <span>Pengaturan</span>
                </Link>
              </div>
            )}
          </div>

          <div className="border-t border-[#e5ebe8] p-3 space-y-1.5">
          <div className="space-y-1.5 border-t border-[#e8ecef] p-3">
            <Link
              href="/workspaces"
              onClick={closeDrawer}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e5ebe8] py-2 text-xs font-semibold text-slate-700"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e8ecef] py-2 text-xs font-semibold text-slate-700"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              Ganti Workspace
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 py-2 text-xs font-semibold text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
