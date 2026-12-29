"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ClockAlert,
  PackageCheck,
  TrendingUp,
} from "lucide-react";
import { useSmartMart } from "@/context/SmartMartContext";
import { NotificationType } from "@/types/inventory";

const TYPE_FILTERS: { value: "All" | NotificationType; label: string }[] = [
  { value: "All", label: "Semua" },
  { value: "out_of_stock", label: "Produk Habis" },
  { value: "critical_stock", label: "Stok Kritis" },
  { value: "expiring_soon", label: "Kedaluwarsa" },
  { value: "demand_surge", label: "Lonjakan Permintaan" },
  { value: "restock", label: "Rekomendasi Restock" },
];

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSmartMart();
  const [typeFilter, setTypeFilter] = useState<"All" | NotificationType>("All");
  const [onlyUnread, setOnlyUnread] = useState(false);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (typeFilter !== "All" && n.type !== typeFilter) return false;
      if (onlyUnread && n.read) return false;
      return true;
    });
  }, [notifications, typeFilter, onlyUnread]);

  const getIcon = (type: NotificationType) => {
    if (type === "out_of_stock" || type === "critical_stock") {
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    }
    if (type === "expiring_soon") {
      return <ClockAlert className="h-4 w-4 text-amber-600" />;
    }
    if (type === "demand_surge") {
      return <TrendingUp className="h-4 w-4 text-sky-600" />;
    }
    return <PackageCheck className="h-4 w-4 text-emerald-600" />;
  };

  const getTargetHref = (type: NotificationType) => {
    if (type === "expiring_soon") return "/expiry";
    if (type === "demand_surge") return "/forecast";
    if (type === "restock") return "/restock";
    return "/inventory";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Notifications & Alerts
          </h1>
          <p className="text-sm text-slate-500">
            Pusat peringatan otomatis untuk stok kritis, produk habis, kedaluwarsa, lonjakan permintaan, dan restock.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <CheckCheck className="h-4 w-4 text-emerald-600" />
          Tandai Semua Dibaca ({unreadCount})
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTypeFilter(t.value)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === t.value
                  ? "border-[#14243A] bg-[#14243A] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={onlyUnread}
            onChange={(e) => setOnlyUnread(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#14243A]"
          />
          Hanya belum dibaca
        </label>
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-14 text-center">
            <Bell className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Tidak ada notifikasi yang sesuai dengan filter.
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-4 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center ${
                n.read
                  ? "border-slate-200/80 bg-white"
                  : "border-orange-200 bg-orange-50/40"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-slate-100 p-2">
                  {getIcon(n.type)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {n.title}
                    </h3>
                    {!n.read && (
                      <span className="h-2 w-2 rounded-full bg-[#F58220]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {n.created_at}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={getTargetHref(n.type)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#14243A] hover:bg-slate-50"
                >
                  Tindak Lanjut
                </Link>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="rounded-lg bg-[#14243A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e3554]"
                  >
                    Tandai Dibaca
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
