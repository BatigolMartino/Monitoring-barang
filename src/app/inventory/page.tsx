"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Boxes,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useSmartMart } from "@/context/SmartMartContext";
import { Product, ProductCategory, StockStatus } from "@/types/inventory";
import { formatIDR, formatNumber, getStockStatus } from "@/lib/calculations";
import { StockStatusBadge } from "@/components/ui/Badge";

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

const STATUSES: ("All" | StockStatus)[] = [
  "All",
  "Healthy",
  "Low Stock",
  "Critical",
  "Out of Stock",
];

export default function InventoryPage() {
  const { products, adjustStock } = useSmartMart();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | ProductCategory>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | StockStatus>("All");
  const [sortBy, setSortBy] = useState<"stock_asc" | "stock_desc" | "name_asc">(
    "stock_asc"
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(5);
  const [adjustNote, setAdjustNote] = useState<string>("Simulasi transaksi kasir / gudang");

  const statusCounts = useMemo(() => {
    const counts: Record<"All" | StockStatus, number> = {
      All: products.length,
      Healthy: 0,
      "Low Stock": 0,
      Critical: 0,
      "Out of Stock": 0,
    };
    for (const p of products) {
      counts[getStockStatus(p)]++;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (categoryFilter !== "All" && p.category !== categoryFilter) {
          return false;
        }
        if (statusFilter !== "All" && getStockStatus(p) !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "stock_asc") return a.current_stock - b.current_stock;
        if (sortBy === "stock_desc") return b.current_stock - a.current_stock;
        return a.name.localeCompare(b.name);
      });
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const activeDetail = useMemo(() => {
    if (!selectedProduct) return null;
    return products.find((p) => p.id === selectedProduct.id) ?? selectedProduct;
  }, [selectedProduct, products]);

  const handleTransaction = (direction: 1 | -1, qtyOverride?: number) => {
    if (!activeDetail) return;
    const qty = qtyOverride ?? adjustQty;
    if (qty <= 0) return;
    adjustStock(activeDetail.id, direction * qty, adjustNote);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Inventory Management
          </h1>
          <p className="text-sm text-slate-500">
            Monitoring {products.length} SKU, status stok, lokasi rak, dan simulasi penyesuaian stok.
          </p>
        </div>
      </div>

      {/* Quick Status Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? "border-[#14243A] bg-[#14243A] text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>{st === "All" ? "Semua SKU" : st}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {statusCounts[st]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk atau kode SKU..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pr-3 pl-10 text-sm text-slate-900 outline-none focus:border-[#14243A] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "All" | ProductCategory)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-[#14243A]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "Semua Kategori" : c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === "stock_asc"
                    ? "stock_desc"
                    : prev === "stock_desc"
                      ? "name_asc"
                      : "stock_asc"
                )
              }
              title="Ubah urutan"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              Urutkan:{" "}
              {sortBy === "stock_asc"
                ? "Stok Terendah"
                : sortBy === "stock_desc"
                  ? "Stok Tertinggi"
                  : "Nama A–Z"}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Boxes className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Tidak ada produk yang cocok dengan filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("All");
                setStatusFilter("All");
              }}
              className="mt-3 rounded-xl bg-[#14243A] px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">SKU</th>
                  <th className="px-4 py-3.5">Produk</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Level Stok</th>
                  <th className="px-4 py-3.5 text-right">Min. Stok</th>
                  <th className="px-4 py-3.5 text-right">Harga Jual</th>
                  <th className="px-4 py-3.5 text-right">Harga Modal</th>
                  <th className="px-4 py-3.5">Lokasi</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const status = getStockStatus(p);
                  const pct = Math.min(
                    100,
                    Math.round(
                      (p.current_stock / Math.max(1, p.minimum_stock * 2)) * 100
                    )
                  );
                  const barColor =
                    status === "Out of Stock"
                      ? "bg-red-500"
                      : status === "Critical"
                        ? "bg-orange-500"
                        : status === "Low Stock"
                          ? "bg-amber-500"
                          : "bg-emerald-500";
                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-slate-50/90"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                        {p.sku}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {p.name}
                        {p.incoming_stock > 0 && (
                          <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                            +{p.incoming_stock} incoming
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                        {p.category}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-16 font-bold text-slate-900">
                            {formatNumber(p.current_stock)}{" "}
                            <span className="text-[11px] font-normal text-slate-400">
                              {p.unit}
                            </span>
                          </span>
                          <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 sm:block">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600">
                        {formatNumber(p.minimum_stock)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800">
                        {formatIDR(p.selling_price)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-500">
                        {formatIDR(p.cost_price)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                        {p.location}
                      </td>
                      <td className="px-4 py-3.5">
                        <StockStatusBadge status={status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(p)}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14243A] shadow-2xs transition-colors hover:border-[#14243A] hover:bg-slate-50"
                        >
                          Detail / Ubah
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Detail & Stock Simulation Modal */}
      {activeDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                  {activeDetail.sku} • {activeDetail.category}
                </span>
                <h2 className="mt-1.5 text-lg font-bold text-[#14243A]">
                  {activeDetail.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-slate-500">Stok Saat Ini</p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {activeDetail.current_stock} {activeDetail.unit}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Safety / Min Stock</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {activeDetail.safety_stock} / {activeDetail.minimum_stock}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <div className="mt-1">
                  <StockStatusBadge status={getStockStatus(activeDetail)} />
                </div>
              </div>
              <div>
                <p className="text-slate-500">Lokasi Rak</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {activeDetail.location}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Margin / Unit</p>
                <p className="mt-1 font-semibold text-emerald-700">
                  {formatIDR(activeDetail.selling_price - activeDetail.cost_price)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Incoming Stock</p>
                <p className="mt-1 font-semibold text-sky-700">
                  +{activeDetail.incoming_stock} {activeDetail.unit}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Simulasi Transaksi & Penyesuaian Stok
                </h3>
                <div className="flex gap-1">
                  {[5, 10, 25].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAdjustQty(preset)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        adjustQty === preset
                          ? "bg-[#14243A] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Perubahan langsung memperbarui status stok, notifikasi, dan rekomendasi restock.
              </p>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Jumlah ({activeDetail.unit})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={adjustQty}
                    onChange={(e) =>
                      setAdjustQty(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-[#14243A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Catatan Simulasi
                  </label>
                  <input
                    type="text"
                    value={adjustNote}
                    onChange={(e) => setAdjustNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#14243A]"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleTransaction(1)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Barang Masuk (+{adjustQty})
                </button>
                <button
                  type="button"
                  onClick={() => handleTransaction(-1)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F58220] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e07316]"
                >
                  <Minus className="h-4 w-4" />
                  Barang Keluar (-{adjustQty})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
