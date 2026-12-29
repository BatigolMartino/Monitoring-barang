"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Info,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSmartMart } from "@/context/SmartMartContext";
import { calculateForecast, formatNumber } from "@/lib/calculations";
import { KpiCard } from "@/components/ui/KpiCard";

export default function ForecastPage() {
  const { products, sales, referenceDate } = useSmartMart();
  const [selectedProductId, setSelectedProductId] = useState<string>("p-01");
  const [horizon, setHorizon] = useState<7 | 14 | 30>(14);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId]
  );

  const forecast = useMemo(
    () => calculateForecast(selectedProduct, sales, referenceDate, horizon),
    [selectedProduct, sales, referenceDate, horizon]
  );

  const topTrendingProducts = useMemo(() => {
    return products
      .map((p) => calculateForecast(p, sales, referenceDate, 14))
      .sort((a, b) => b.trendPercent - a.trendPercent)
      .slice(0, 6);
  }, [products, sales, referenceDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            AI Demand Forecasting
          </h1>
          <p className="text-sm text-slate-500">
            Prediksi kebutuhan 7, 14, dan 30 hari berbasis histori penjualan, moving average, dan tren permintaan.
          </p>
        </div>
      </div>

      {/* Transparency Banner (PRD 5.3) */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-xs text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
        <div>
          <span className="font-semibold">Model Baseline Transparan (Prototype):</span>{" "}
          Perhitungan prediksi menggunakan kombinasi <em>Moving Average</em> (7 & 14 hari),{" "}
          <em>damped linear trend</em>, dan faktor musiman akhir pekan (+12%). Ini adalah algoritma baseline yang dapat dijelaskan, bukan model machine learning produksi yang telah dilatih.
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <label
            htmlFor="forecast-product"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Pilih Produk (SKU)
          </label>
          <select
            id="forecast-product"
            value={selectedProduct.id}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="mt-1.5 w-full max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-[#14243A]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} ({p.category})
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Horizon Prediksi
          </span>
          <div className="mt-1.5 inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {([7, 14, 30] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  horizon === h
                    ? "bg-[#14243A] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {h} Hari
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Prediksi 7 Hari"
          value={`${formatNumber(forecast.predicted7d)} ${selectedProduct.unit}`}
          subtitle={`Rata-rata 7h: ${forecast.avgDailySales7d}/hari`}
          icon={TrendingUp}
          tone="navy"
        />
        <KpiCard
          title="Prediksi 30 Hari"
          value={`${formatNumber(forecast.predicted30d)} ${selectedProduct.unit}`}
          subtitle={`Prediksi 14h: ${formatNumber(forecast.predicted14d)} ${selectedProduct.unit}`}
          icon={Sparkles}
          tone="orange"
        />
        <KpiCard
          title="Tren & Confidence"
          value={`${forecast.trendPercent > 0 ? "+" : ""}${forecast.trendPercent}%`}
          subtitle={`Confidence indikator: ${forecast.confidence}%`}
          icon={
            forecast.trendDirection === "up"
              ? ArrowUpRight
              : forecast.trendDirection === "down"
                ? ArrowDownRight
                : ArrowRight
          }
          tone={
            forecast.trendDirection === "up"
              ? "green"
              : forecast.trendDirection === "down"
                ? "red"
                : "amber"
          }
        />
        <KpiCard
          title="Saran Safety Stock"
          value={`${forecast.suggestedSafetyStock} ${selectedProduct.unit}`}
          subtitle={`Safety stock saat ini: ${selectedProduct.safety_stock} ${selectedProduct.unit}`}
          icon={ShieldCheck}
          tone="green"
        />
      </div>

      {/* Actual vs Forecast Chart */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Grafik Actual vs Forecast — {selectedProduct.name}
            </h2>
            <p className="text-xs text-slate-500">
              14 hari penjualan aktual (kiri) dan proyeksi {horizon} hari ke depan beserta rentang ketidakpastian
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600">
            Stok saat ini:{" "}
            <strong className="text-[#14243A]">
              {selectedProduct.current_stock} {selectedProduct.unit}
            </strong>
          </span>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecast.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="upper"
                name="Batas Atas"
                stroke="none"
                fill="#F58220"
                fillOpacity={0.12}
              />
              <Line
                type="monotone"
                dataKey="actual"
                name="Penjualan Aktual"
                stroke="#14243A"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                name="Prediksi Permintaan"
                stroke="#F58220"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Rising Demand Products */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Produk dengan Tren Permintaan Meningkat Tertinggi
        </h2>
        <p className="mb-4 text-xs text-slate-500">
          Klik produk untuk melihat grafik proyeksi detailnya di atas.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topTrendingProducts.map((item) => (
            <button
              key={item.product.id}
              type="button"
              onClick={() => setSelectedProductId(item.product.id)}
              className={`rounded-xl border p-4 text-left transition-all ${
                item.product.id === selectedProduct.id
                  ? "border-[#F58220] bg-orange-50/40 ring-1 ring-[#F58220]"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {item.product.name}
                </p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                  +{item.trendPercent}%
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Prediksi 7h: <strong>{item.predicted7d} {item.product.unit}</strong> • Confidence {item.confidence}%
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
