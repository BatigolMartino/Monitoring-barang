"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Boxes,
  ClockAlert,
  LayoutDashboard,
  MapPin,
  Menu,
  PackageCheck,
  RotateCcw,
  Settings,
  Sparkles,
  Store,
  TrendingUp,
  X,
} from "lucide-react";
import { useSmartMart } from "@/context/SmartMartContext";

const NAV_GROUPS = [
  {
    group: "Operasional",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/inventory", label: "Inventory", icon: Boxes },
      { href: "/expiry", label: "Expiry Monitor", icon: ClockAlert },
    ],
  },
  {
    group: "Intelligence & Aksi",
    items: [
      { href: "/forecast", label: "AI Forecast", icon: TrendingUp },
      { href: "/restock", label: "Smart Restock", icon: PackageCheck },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    group: "Sistem",
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Executive Overview",
  "/inventory": "Inventory Management",
  "/forecast": "AI Demand Forecasting",
  "/expiry": "Expiry Monitor (FEFO)",
  "/restock": "Smart Restock Recommendation",
  "/analytics": "Analytics & Reports",
  "/notifications": "Notifications & Alerts",
  "/settings": "Settings & Demo Guide",
};

function SidebarContent({
  pathname,
  unreadCount,
  activeBranch,
  onClose,
}: {
  pathname: string;
  unreadCount: number;
  activeBranch: { branch_name: string; location: string; manager: string };
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0E1A2B] via-[#14243A] to-[#1A2F4B] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4.5">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F58220] to-[#EA580C] text-white shadow-md shadow-orange-950/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight">
              SMARTMART <span className="text-[#F58220]">AI</span>
            </div>
            <p className="text-[10px] font-medium text-slate-300">
              Right Stock. Right Time. Less Waste.
            </p>
          </div>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((section) => (
          <div key={section.group}>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {section.group}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const isNotif = item.href === "/notifications";
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-[#F58220] to-[#EA580C] text-white shadow-md shadow-orange-950/25"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                          isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                        }`}
                      />
                      {item.label}
                    </span>
                    {isNotif && unreadCount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? "bg-white text-[#F58220]"
                            : "bg-[#F58220] text-white"
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-300 backdrop-blur-xs">
          <div className="flex items-center gap-2 font-semibold text-white">
            <Store className="h-3.5 w-3.5 text-[#F58220]" />
            <span className="truncate">{activeBranch.branch_name}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-300">
            <MapPin className="h-3 w-3 text-slate-400" />
            <span>{activeBranch.location}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Manager: {activeBranch.manager}
          </p>
          <div className="mt-2.5 border-t border-white/10 pt-2 text-[10px] leading-relaxed text-slate-400">
            Prototype Independen v1.0 • Data Simulasi
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const {
    isHydrated,
    branchId,
    activeBranch,
    branches,
    unreadCount,
    switchBranch,
    resetDemoData,
  } = useSmartMart();

  const handleReset = () => {
    resetDemoData();
    setResetToast(true);
    setTimeout(() => setResetToast(false), 2500);
  };

  const currentPageTitle = PAGE_TITLES[pathname] ?? "SMARTMART AI";

  return (
    <div className="flex min-h-screen bg-[#f1f5f9]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen shadow-xl shadow-slate-900/5">
          <SidebarContent
            pathname={pathname}
            unreadCount={unreadCount}
            activeBranch={activeBranch}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] shadow-2xl">
            <SidebarContent
              pathname={pathname}
              unreadCount={unreadCount}
              activeBranch={activeBranch}
              onClose={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Buka navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2.5">
                <span className="hidden text-sm font-semibold text-[#14243A] sm:inline">
                  {currentPageTitle}
                </span>
                <span className="hidden h-4 w-px bg-slate-200 md:inline" />
                <span className="hidden items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#D96B0B] md:inline-flex">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F58220]" />
                  Simulasi Aktif
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5">
                <Store className="hidden h-3.5 w-3.5 text-[#14243A] sm:inline" />
                <label htmlFor="branch-select" className="sr-only">
                  Pilih Cabang Simulasi
                </label>
                <select
                  id="branch-select"
                  value={branchId}
                  onChange={(e) => switchBranch(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 outline-none sm:text-xs"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.branch_name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleReset}
                title="Reset Data Demo ke Kondisi Awal"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">Reset Demo</span>
              </button>

              <Link
                href="/notifications"
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-2xs transition-colors hover:bg-slate-50"
                aria-label="Notifikasi"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F58220] px-1 text-[10px] font-bold text-white shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {resetToast && (
            <div className="border-t border-emerald-200 bg-emerald-50 px-6 py-2 text-xs font-medium text-emerald-800">
              Data simulasi cabang {activeBranch.branch_name} berhasil di-reset ke kondisi awal.
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {!isHydrated ? (
            <div className="flex h-64 items-center justify-center">
              <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#14243A] border-t-transparent" />
                Memuat data simulasi SMARTMART AI...
              </div>
            </div>
          ) : (
            children
          )}
        </main>

        <footer className="border-t border-slate-200/80 bg-white/80 px-6 py-3 text-center text-[11px] text-slate-500">
          SMARTMART AI — Prototype Independen untuk Demonstrasi Manajemen Inventaris Retail. Penyebutan Alfamart hanya sebagai konteks studi kasus dan bukan produk resmi perusahaan.
        </footer>
      </div>
    </div>
  );
}
