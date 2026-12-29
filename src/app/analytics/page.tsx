"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ClockAlert,
  Download,
  Layers,
  Package,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSmartMart } from "@/context/SmartMartContext";
import { ProductCategory } from "@/types/inventory";
import {
  addDays,
  formatIDR,
  formatNumber,
  getBatchRiskValue,
  getDaysUntilExpiry,
  getExpiryStatus,
  getStockStatus,
} from "@/lib/calculations";
import { KpiCard } from "@/components/ui/KpiCard";

const CATEGORIES: ("All" | ProductCategory)[] = [
  "All",
  "Instant Food",
  "Minuman",
  "Makanan",
  "Dairy",
  "Snack",
  "Personal Care",
  "Household",
];

export default function AnalyticsPage() {
  const { products, sales, batches, branches, referenceDate, activeBranch } =
    useSmartMart();
  const [daysRange, setDaysRange] = useState<7 | 14 | 30>(30);
  const [category, setCategory] = useState<"All" | ProductCategory>("All");

  const filteredProducts = useMemo(
    () =>
      category === "All"
        ? products
        : products.filter((p) => p.category === category),
    [products, category]
  );

  const analytics = useMemo(() => {
    const startDate = addDays(referenceDate, -(daysRange - 1));
    const prodMap = new Map(filteredProducts.map((p) => [p.id, p]));

    let totalUnitsSold = 0;
    let totalRevenue = 0;
    let totalCogs = 0;

    const dailyMap = new Map<string, { date: string; label: string; revenue: number; units: number }>();
    for (let i = daysRange - 1; i >= 0; i--) {
      const d = addDays(referenceDate, -i);
      dailyMap.set(d, { date: d, label: d.slice(5), revenue: 0, units: 0 });
    }

    const catMap = new Map<
      string,
      { category: string; revenue: number; units: number; inventoryValue: number }
    >();

    for (const p of filteredProducts) {
      const existing = catMap.get(p.category) ?? {
        category: p.category,
        revenue: 0,
        units: 0,
        inventoryValue: 0,
      };
      existing.inventoryValue += p.current_stock * p.cost_price;
      catMap.set(p.category, existing);
    }

    for (const s of sales) {
      if (s.transaction_date < startDate) continue;
      const prod = prodMap.get(s.product_id);
      if (!prod) continue;

      const rev = s.quantity * prod.selling_price;
      const cogs = s.quantity * prod.cost_price;
      totalUnitsSold += s.quantity;
      totalRevenue += rev;
      totalCogs += cogs;

      const dayBucket = dailyMap.get(s.transaction_date);
      if (dayBucket) {
        dayBucket.revenue += rev;
        dayBucket.units += s.quantity;
      }

      const catBucket = catMap.get(prod.category);
      if (catBucket) {
        catBucket.revenue += rev;
        catBucket.units += s.quantity;
      }
    }

    const inventoryValue = filteredProducts.reduce(
      (sum, p) => sum + p.current_stock * p.cost_price,
      0
    );
    const annualizedCogs = totalCogs * (365 / daysRange);
    const inventoryTurnover =
      inventoryValue > 0 ? Number((annualizedCogs / inventoryValue).toFixed(1)) : 0;

    const outOfStockCount = filteredProducts.filter(
      (p) => getStockStatus(p) === "Out of Stock"
    ).length;
    const stockoutRate =
      filteredProducts.length > 0
        ? Number(((outOfStockCount / filteredProducts.length) * 100).toFixed(1))
        : 0;

    const overstockProducts = filteredProducts.filter(
      (p) => p.current_stock >= p.minimum_stock * 2.5
    );

    const expiryRiskValue = batches.reduce((sum, b) => {
      const prod = prodMap.get(b.product_id);
      if (!prod) return sum;
      const st = getExpiryStatus(getDaysUntilExpiry(b.expiry_date, referenceDate));
      if (st === "Expired" || st === "Critical" || st === "Warning") {
        return sum + getBatchRiskValue(b, prod);
      }
      return sum;
    }, 0);

    return {
      totalUnitsSold,
      totalRevenue,
      inventoryValue,
      inventoryTurnover,
      stockoutRate,
      overstockCount: overstockProducts.length,
      overstockProducts,
      expiryRiskValue,
      dailySeries: Array.from(dailyMap.values()),
      categorySeries: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
    };
  }, [filteredProducts, sales, batches, daysRange, referenceDate]);

  const handleExportCsv = () => {
    const headers = [
      "SKU",
      "Nama Produk",
      "Kategori",
      "Stok Saat Ini",
      "Minimum Stock",
      "Safety Stock",
      "Status Stok",
      "Harga Jual",
      "Harga Modal",
      "Nilai Inventaris",
    ];
    const rows = filteredProducts.map((p) => [
      p.sku,
      `"${p.name.replace(/"/g, '""')}"`,
      p.category,
      p.current_stock,
      p.minimum_stock,
      p.safety_stock,
      getStockStatus(p),
      p.selling_price,
      p.cost_price,
      p.current_stock * p.cost_price,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartmart-analytics-${activeBranch.id}-${referenceDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Analytics & Reports
          </h1>
          <p className="text-sm text-slate-500">
            Performa penjualan, inventory turnover, risiko overstock/expiry, dan perbandingan antar cabang.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-[#14243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3554]"
        >
          <Download className="h-4 w-4" />
          Export Laporan CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Periode:
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDaysRange(d)}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  daysRange === d
                    ? "bg-[#14243A] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {d} Hari
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Kategori:
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as "All" | ProductCategory)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#14243A]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "Semua Kategori" : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title={`Estimasi Omzet (${daysRange} Hari)`}
          value={formatIDR(analytics.totalRevenue)}
          subtitle={`${formatNumber(analytics.totalUnitsSold)} unit terjual`}
          icon={TrendingUp}
          tone="navy"
        />
        <KpiCard
          title="Inventory Turnover (Annualized)"
          value={`${analytics.inventoryTurnover}x`}
          subtitle={`Nilai inventaris: ${formatIDR(analytics.inventoryValue)}`}
          icon={Activity}
          tone="green"
        />
        <KpiCard
          title="Stockout Rate"
          value={`${analytics.stockoutRate}%`}
          subtitle={`${analytics.overstockCount} SKU Overstock • Risiko Expiry ${formatIDR(analytics.expiryRiskValue)}`}
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#14243A]" />
            <h2 className="text-base font-semibold text-slate-900">
              Tren Omzet Harian ({daysRange} Hari)
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}jt`}
                />
                <Tooltip
                  formatter={(v) => [formatIDR(Number(v)), "Omzet"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#F58220"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#14243A]" />
            <h2 className="text-base font-semibold text-slate-900">
              Performa Penjualan per Kategori
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.categorySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}jt`}
                />
                <Tooltip
                  formatter={(v) => [formatIDR(Number(v)), "Omzet"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="revenue" fill="#14243A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overstock & Multi-branch Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <Package className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Deteksi Overstock (&ge; 2.5× Min. Stock)
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {analytics.overstockProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Tidak ada produk overstock pada kategori terpilih.
              </p>
            ) : (
              analytics.overstockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.category} • Min: {p.minimum_stock} {p.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-amber-700">
                      {p.current_stock} {p.unit}
                    </p>
                    <p className="text-xs text-slate-500">
                      Modal tertahan: {formatIDR(p.current_stock * p.cost_price)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <ClockAlert className="h-4 w-4 text-[#14243A]" />
            <h2 className="text-base font-bold text-slate-900">
              Perbandingan Performa Multi-Cabang (Simulasi)
            </h2>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branches}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="location" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="turnover_rate"
                  name="Turnover (x)"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="stockout_rate"
                  name="Stockout (%)"
                  fill="#ef4444"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-3">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-1.5">Cabang</th>
                  <th className="py-1.5">Manager</th>
                  <th className="py-1.5 text-right">Turnover</th>
                  <th className="py-1.5 text-right">Stockout</th>
                  <th className="py-1.5 text-right">Risiko Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branches.map((b) => (
                  <tr
                    key={b.id}
                    className={
                      b.id === activeBranch.id ? "bg-orange-50/50 font-semibold" : ""
                    }
                  >
                    <td className="py-2 text-slate-800">{b.location}</td>
                    <td className="py-2 text-slate-500">{b.manager}</td>
                    <td className="py-2 text-right text-emerald-700">
                      {b.turnover_rate}x
                    </td>
                    <td className="py-2 text-right text-red-600">
                      {b.stockout_rate}%
                    </td>
                    <td className="py-2 text-right text-amber-600">
                      {b.expiry_risk_rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
