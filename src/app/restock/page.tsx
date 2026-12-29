"use client";

import React, { useMemo } from "react";
import {
  Calculator,
  Check,
  PackageCheck,
  Wallet,
  X,
} from "lucide-react";
import { useSmartMart } from "@/context/SmartMartContext";
import { formatIDR, formatNumber } from "@/lib/calculations";
import { KpiCard } from "@/components/ui/KpiCard";
import { PriorityBadge, RestockStatusBadge } from "@/components/ui/Badge";

export default function RestockPage() {
  const {
    restockRecommendations,
    approveRestock,
    rejectRestock,
    updateRestockQuantity,
  } = useSmartMart();

  const summary = useMemo(() => {
    const pending = restockRecommendations.filter((r) => r.status === "Pending");
    const approved = restockRecommendations.filter((r) => r.status === "Approved");
    const totalPendingCost = pending.reduce((sum, r) => sum + r.estimated_cost, 0);
    const urgentCount = pending.filter((r) => r.priority === "Urgent").length;
    return {
      totalItems: restockRecommendations.length,
      pendingCount: pending.length,
      approvedCount: approved.length,
      totalPendingCost,
      urgentCount,
    };
  }, [restockRecommendations]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
          Smart Restock Recommendation
        </h1>
        <p className="text-sm text-slate-500">
          Rekomendasi pengadaan barang berbasis Reorder Point, Lead Time, Safety Stock, dan simulasi persetujuan PO.
        </p>
      </div>

      {/* Formula Explanation Box (PRD 5.5) */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
          <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-[#14243A]" />
          <div className="text-xs">
            <p className="font-semibold text-[#14243A]">Rumus Reorder Point</p>
            <p className="mt-1 font-mono text-slate-700">
              Reorder Point = (Average Daily Sales × Lead Time) + Safety Stock
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-lg bg-orange-50/70 p-3">
          <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" />
          <div className="text-xs">
            <p className="font-semibold text-[#14243A]">Rumus Recommended Order</p>
            <p className="mt-1 font-mono text-slate-700">
              Recommended Order = max(0, Target Stock − Current Stock − Incoming Stock)
            </p>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Menunggu Approval"
          value={summary.pendingCount}
          subtitle={`${summary.urgentCount} prioritas Urgent`}
          icon={PackageCheck}
          tone="orange"
        />
        <KpiCard
          title="Estimasi Biaya Pengadaan"
          value={formatIDR(summary.totalPendingCost)}
          subtitle="Untuk item status Pending"
          icon={Wallet}
          tone="navy"
        />
        <KpiCard
          title="PO Disetujui (Simulasi)"
          value={summary.approvedCount}
          subtitle="Masuk ke Incoming Stock"
          icon={Check}
          tone="green"
        />
        <KpiCard
          title="Total SKU Direkomendasikan"
          value={summary.totalItems}
          subtitle="Dihitung otomatis dari histori"
          icon={Calculator}
          tone="amber"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3 text-right">Stok / Incoming</th>
                <th className="px-4 py-3 text-right">Avg Sales/Hari</th>
                <th className="px-4 py-3 text-right">Reorder Point</th>
                <th className="px-4 py-3 text-right">Target</th>
                <th className="px-4 py-3 text-right">Jumlah Order</th>
                <th className="px-4 py-3 text-right">Estimasi Biaya</th>
                <th className="px-4 py-3">Prioritas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {restockRecommendations.map((rec) => {
                const isPending = rec.status === "Pending";
                return (
                  <tr key={rec.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {rec.product.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rec.product.sku} • Lead time {rec.product.lead_time}h •{" "}
                        {rec.reason}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-slate-900">
                        {rec.product.current_stock}
                      </span>
                      {rec.product.incoming_stock > 0 && (
                        <span className="block text-[11px] font-medium text-sky-600">
                          +{rec.product.incoming_stock} incoming
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {rec.avg_daily_sales}/hari
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                      {rec.reorder_point}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-500">
                      {rec.target_stock}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isPending ? (
                        <input
                          type="number"
                          min={0}
                          max={2000}
                          value={rec.effective_quantity}
                          onChange={(e) =>
                            updateRestockQuantity(
                              rec.product_id,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right text-sm font-semibold text-slate-900 outline-none focus:border-[#14243A]"
                        />
                      ) : (
                        <span className="font-semibold text-slate-900">
                          {formatNumber(rec.effective_quantity)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-800">
                      {formatIDR(rec.effective_quantity * rec.product.cost_price)}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={rec.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <RestockStatusBadge status={rec.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isPending ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              approveRestock(rec.product_id, rec.effective_quantity)
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectRestock(rec.product_id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Diproses
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
