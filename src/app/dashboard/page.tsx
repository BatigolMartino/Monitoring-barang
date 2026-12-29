"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  ClockAlert,
  PackageCheck,
  Sparkles,
  TrendingDown,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSmartMart } from "@/context/SmartMartContext";
import {
  addDays,
  formatDateID,
  formatIDR,
  formatNumber,
  getDaysUntilExpiry,
  getExpiryStatus,
  getStockStatus,
} from "@/lib/calculations";
import { KpiCard } from "@/components/ui/KpiCard";
import {
  ExpiryStatusBadge,
  PriorityBadge,
  StockStatusBadge,
} from "@/components/ui/Badge";

const HEALTH_COLORS: Record<string, string> = {
  Healthy: "#10b981",
  "Low Stock": "#f59e0b",
  Critical: "#f97316",
  "Out of Stock": "#ef4444",
};

export default function DashboardPage() {
  const {
    activeBranch,
    referenceDate,
    products,
    sales,
    batches,
    restockRecommendations,
    activityLogs,
  } = useSmartMart();

  const metrics = useMemo(() => {
    const totalSku = products.length;
    const totalValue = products.reduce(
      (sum, p) => sum + p.current_stock * p.cost_price,
      0
    );

    const statusCounts: Record<string, number> = {
      Healthy: 0,
      "Low Stock": 0,
      Critical: 0,
      "Out of Stock": 0,
    };

    const criticalProducts = [];
    for (const p of products) {
      const st = getStockStatus(p);
      statusCounts[st] = (statusCounts[st] ?? 0) + 1;
      if (st === "Critical" || st === "Out of Stock") {
        criticalProducts.push({ product: p, status: st });
      }
    }

    const expiringBatches = batches
      .map((b) => {
        const days = getDaysUntilExpiry(b.expiry_date, referenceDate);
        const expStatus = getExpiryStatus(days);
        const prod = products.find((p) => p.id === b.product_id);
        return { batch: b, days, expStatus, product: prod };
      })
      .filter(
        (x) =>
          x.expStatus === "Expired" ||
          x.expStatus === "Critical" ||
          x.expStatus === "Warning"
      )
      .sort((a, b) => a.days - b.days);

    const potentialStockouts = restockRecommendations.filter(
      (r) =>
        r.product.current_stock / Math.max(1, r.avg_daily_sales) <=
        r.product.lead_time
    );

    const healthyPct =
      totalSku > 0 ? Math.round((statusCounts.Healthy / totalSku) * 100) : 0;

    return {
      totalSku,
      totalValue,
      criticalCount: statusCounts.Critical + statusCounts["Out of Stock"],
      expiringCount: expiringBatches.length,
      potentialStockoutCount: potentialStockouts.length,
      healthyPct,
      statusCounts,
      criticalProducts: criticalProducts.slice(0, 6),
      expiringBatches: expiringBatches.slice(0, 5),
    };
  }, [products, batches, referenceDate, restockRecommendations]);

  const salesTrendData = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const days: { date: string; label: string; units: number; revenue: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(referenceDate, -i);
      days.push({ date: d, label: d.slice(5), units: 0, revenue: 0 });
    }
    const dayMap = new Map(days.map((d) => [d.date, d]));
    for (const s of sales) {
      const bucket = dayMap.get(s.transaction_date);
      if (bucket) {
        bucket.units += s.quantity;
        const p = productMap.get(s.product_id);
        if (p) bucket.revenue += s.quantity * p.selling_price;
      }
    }
    return days;
  }, [sales, products, referenceDate]);

  const healthChartData = useMemo(
    () =>
      Object.entries(metrics.statusCounts).map(([name, value]) => ({
        name,
        value,
        color: HEALTH_COLORS[name] ?? "#64748b",
      })),
    [metrics.statusCounts]
  );

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#14243A] via-[#1C3252] to-[#233E63] p-6 text-white shadow-lg shadow-slate-900/10">
        <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#F58220]/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-orange-300 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#F58220]" />
              Inventory Intelligence • {formatDateID(referenceDate)}
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Executive Overview
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Cabang aktif:{" "}
              <span className="font-semibold text-white">
                {activeBranch.branch_name}
              </span>{" "}
              • Store Manager: {activeBranch.manager}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                Skor Kesehatan Stok
              </p>
              <p className="text-xl font-bold text-emerald-300">
                {metrics.healthyPct}%{" "}
                <span className="text-xs font-normal text-slate-300">Healthy</span>
              </p>
            </div>
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              Kelola Stok
            </Link>
            <Link
              href="/restock"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F58220] to-[#EA580C] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-orange-950/30 transition-transform hover:scale-[1.02]"
            >
              Tinjau Smart Restock
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Total SKU Aktif"
          value={formatNumber(metrics.totalSku)}
          subtitle="7 kategori produk retail"
          icon={Boxes}
          tone="navy"
        />
        <KpiCard
          title="Nilai Inventaris"
          value={formatIDR(metrics.totalValue)}
          subtitle="Berdasarkan harga modal"
          icon={Wallet}
          tone="green"
        />
        <KpiCard
          title="Stok Kritis & Habis"
          value={metrics.criticalCount}
          subtitle="Perlu tindakan segera"
          icon={AlertTriangle}
          tone="red"
          badge="Prioritas"
        />
        <KpiCard
          title="Batch Berisiko Expiry"
          value={metrics.expiringCount}
          subtitle="Expired / <= 30 hari"
          icon={ClockAlert}
          tone="amber"
        />
        <KpiCard
          title="Potensi Stockout"
          value={metrics.potentialStockoutCount}
          subtitle="Suplai < lead time"
          icon={TrendingDown}
          tone="orange"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tren Penjualan 14 Hari Terakhir
              </h2>
              <p className="text-xs text-slate-500">
                Total unit terjual per hari di seluruh kategori
              </p>
            </div>
            <Link
              href="/forecast"
              className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#D96B0B] transition-colors hover:bg-orange-100"
            >
              Lihat AI Forecast →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrendData}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14243A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#14243A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${formatNumber(Number(value))} unit`, "Terjual"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="units"
                  stroke="#14243A"
                  strokeWidth={2.5}
                  fill="url(#salesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-2">
            <h2 className="text-base font-bold text-slate-900">
              Kondisi Kesehatan Stok
            </h2>
            <p className="text-xs text-slate-500">
              Distribusi {metrics.totalSku} SKU saat ini
            </p>
          </div>
          <div className="relative h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {healthChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [`${val} SKU`, "Jumlah"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-900">
                {metrics.totalSku}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                Total SKU
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {healthChartData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2"
              >
                <span className="flex items-center gap-1.5 font-medium text-slate-600">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-bold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actionable Lists Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Critical Stock Alerts */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-red-50 p-1.5 text-red-600">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Critical Stock Alerts
              </h2>
            </div>
            <Link
              href="/inventory"
              className="text-xs font-semibold text-[#F58220] hover:underline"
            >
              Semua Produk →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.criticalProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Tidak ada produk berstatus kritis saat ini.
              </p>
            ) : (
              metrics.criticalProducts.map(({ product, status }) => {
                const ratio = Math.min(
                  100,
                  Math.round(
                    (product.current_stock / Math.max(1, product.minimum_stock)) *
                      100
                  )
                );
                return (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {product.name}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              status === "Out of Stock"
                                ? "bg-red-500"
                                : "bg-orange-500"
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {product.location} • Min: {product.minimum_stock}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="text-sm font-bold text-slate-900">
                        {product.current_stock} {product.unit}
                      </span>
                      <StockStatusBadge status={status} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Top Restock Recommendations */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-slate-100 p-1.5 text-[#14243A]">
                <PackageCheck className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Rekomendasi Smart Restock
              </h2>
            </div>
            <Link
              href="/restock"
              className="text-xs font-semibold text-[#F58220] hover:underline"
            >
              Proses Approval →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {restockRecommendations.slice(0, 5).map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {rec.product.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Saran order:{" "}
                    <span className="font-semibold text-slate-700">
                      {rec.effective_quantity} {rec.product.unit}
                    </span>{" "}
                    • {formatIDR(rec.estimated_cost)}
                  </p>
                </div>
                <PriorityBadge priority={rec.priority} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Expiring Soon & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-amber-50 p-1.5 text-amber-600">
                <ClockAlert className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Batch Mendekati Kedaluwarsa (FEFO)
              </h2>
            </div>
            <Link
              href="/expiry"
              className="text-xs font-semibold text-[#F58220] hover:underline"
            >
              Expiry Monitor →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.expiringBatches.map(({ batch, days, expStatus, product }) => (
              <div
                key={batch.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {product?.name ?? batch.product_id}
                  </p>
                  <p className="text-xs text-slate-500">
                    Batch <span className="font-mono">{batch.batch_code}</span> •{" "}
                    {batch.quantity} unit •{" "}
                    <span className="font-medium text-slate-700">
                      {days < 0
                        ? `Lewat ${Math.abs(days)} hari`
                        : `Sisa ${days} hari`}
                    </span>
                  </p>
                </div>
                <ExpiryStatusBadge status={expStatus} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Aktivitas Terbaru
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
              Log simulasi lokal
            </span>
          </div>
          <div className="relative space-y-3 pl-4 before:absolute before:top-2 before:bottom-2 before:left-1.5 before:w-0.5 before:bg-slate-200">
            {activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="relative">
                <span className="absolute top-2 -left-3.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#F58220] shadow-2xs" />
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#14243A]">
                      {log.action}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{log.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
