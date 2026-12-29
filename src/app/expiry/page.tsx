"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  ClockAlert,
  ShieldAlert,
  Trash2,
  Wallet,
} from "lucide-react";
import { useSmartMart } from "@/context/SmartMartContext";
import { ExpiryStatus } from "@/types/inventory";
import {
  formatDateID,
  formatIDR,
  formatNumber,
  getBatchRiskValue,
  getDaysUntilExpiry,
  getExpiryStatus,
} from "@/lib/calculations";
import { KpiCard } from "@/components/ui/KpiCard";
import { ExpiryStatusBadge } from "@/components/ui/Badge";

const EXPIRY_FILTERS: ("All" | ExpiryStatus)[] = [
  "All",
  "Expired",
  "Critical",
  "Warning",
  "Safe",
];

function getRecommendationText(status: ExpiryStatus, prioritized?: boolean): string {
  if (status === "Expired") return "Tarik dari rak & karantina (Write-off)";
  if (status === "Critical") {
    return prioritized
      ? "FEFO Aktif — Terapkan diskon cepat 30–50%"
      : "Prioritaskan FEFO + Promo Bundling / Diskon";
  }
  if (status === "Warning") {
    return prioritized
      ? "FEFO Aktif — Sudah di baris paling depan rak"
      : "Pindahkan ke barisan depan rak (FEFO)";
  }
  return "Pantau rutin sesuai jadwal";
}

export default function ExpiryMonitorPage() {
  const {
    batches,
    products,
    referenceDate,
    prioritizeBatchFefo,
    disposeExpiredBatch,
  } = useSmartMart();
  const [filter, setFilter] = useState<"All" | ExpiryStatus>("All");

  const enrichedBatches = useMemo(() => {
    const prodMap = new Map(products.map((p) => [p.id, p]));
    return batches
      .map((b) => {
        const product = prodMap.get(b.product_id);
        const days = getDaysUntilExpiry(b.expiry_date, referenceDate);
        const status = getExpiryStatus(days);
        const riskValue = product ? getBatchRiskValue(b, product) : 0;
        return { batch: b, product, days, status, riskValue };
      })
      .sort((a, b) => a.days - b.days); // FEFO: earliest expiry first
  }, [batches, products, referenceDate]);

  const summary = useMemo(() => {
    let expiredCount = 0;
    let criticalCount = 0;
    let affectedUnits = 0;
    let atRiskValue = 0;

    for (const item of enrichedBatches) {
      if (item.status === "Expired") expiredCount++;
      if (item.status === "Critical") criticalCount++;
      if (item.status !== "Safe") {
        affectedUnits += item.batch.quantity;
        atRiskValue += item.riskValue;
      }
    }
    return {
      totalBatches: enrichedBatches.length,
      urgentBatches: expiredCount + criticalCount,
      affectedUnits,
      atRiskValue,
    };
  }, [enrichedBatches]);

  const visibleBatches = useMemo(() => {
    if (filter === "All") return enrichedBatches;
    return enrichedBatches.filter((x) => x.status === filter);
  }, [enrichedBatches, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
          Expiry Monitor & Simulasi FEFO
        </h1>
        <p className="text-sm text-slate-500">
          Pemantauan batch berdasarkan tanggal kedaluwarsa dengan prioritas{" "}
          <strong>FEFO (First Expired, First Out)</strong>.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Batch Terpantau"
          value={summary.totalBatches}
          subtitle="Diurutkan otomatis FEFO"
          icon={ClockAlert}
          tone="navy"
        />
        <KpiCard
          title="Expired & Critical (<7h)"
          value={summary.urgentBatches}
          subtitle="Perlu tindakan segera"
          icon={AlertOctagon}
          tone="red"
        />
        <KpiCard
          title="Stok Terdampak (<=30h)"
          value={`${formatNumber(summary.affectedUnits)} unit`}
          subtitle="Expired, Critical & Warning"
          icon={ShieldAlert}
          tone="amber"
        />
        <KpiCard
          title="Estimasi Nilai Berisiko"
          value={formatIDR(summary.atRiskValue)}
          subtitle="Potensi kerugian modal"
          icon={Wallet}
          tone="orange"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {EXPIRY_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === f
                ? "border-[#14243A] bg-[#14243A] text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f === "All"
              ? "Semua Batch"
              : f === "Critical"
                ? "Critical (<7 hari)"
                : f === "Warning"
                  ? "Warning (7–30 hari)"
                  : f === "Safe"
                    ? "Safe (>30 hari)"
                    : "Expired"}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Urutan FEFO</th>
                <th className="px-4 py-3">Kode Batch</th>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Tgl Kedaluwarsa</th>
                <th className="px-4 py-3 text-right">Stok Batch</th>
                <th className="px-4 py-3 text-right">Nilai Berisiko</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Rekomendasi Tindakan</th>
                <th className="px-4 py-3 text-right">Simulasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBatches.map(({ batch, product, days, status, riskValue }, index) => (
                <tr key={batch.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-[#14243A]">
                    #{index + 1}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {batch.batch_code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">
                      {product?.name ?? batch.product_id}
                    </p>
                    <p className="text-xs text-slate-400">{batch.location}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    <div>{formatDateID(batch.expiry_date)}</div>
                    <div
                      className={`font-semibold ${
                        days < 0
                          ? "text-red-600"
                          : days < 7
                            ? "text-orange-600"
                            : "text-slate-500"
                      }`}
                    >
                      {days < 0
                        ? `Lewat ${Math.abs(days)} hari`
                        : `${days} hari lagi`}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {batch.quantity} {product?.unit ?? "unit"}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    {formatIDR(riskValue)}
                  </td>
                  <td className="px-4 py-3">
                    <ExpiryStatusBadge status={status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {getRecommendationText(status, batch.fefo_prioritized)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {status === "Expired" ? (
                      <button
                        type="button"
                        onClick={() => disposeExpiredBatch(batch.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Karantina
                      </button>
                    ) : status === "Critical" || status === "Warning" ? (
                      batch.fefo_prioritized ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          FEFO Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => prioritizeBatchFefo(batch.id)}
                          className="rounded-lg bg-[#F58220] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#e07316]"
                        >
                          Prioritaskan FEFO
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-slate-400">Aman</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
