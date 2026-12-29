"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Presentation,
  RotateCcw,
  ShieldAlert,
  Store,
} from "lucide-react";
import { useSmartMart } from "@/context/SmartMartContext";

const DEMO_SCENARIO = [
  {
    step: "1. Masalah",
    desc: "Tunjukkan produk dengan stok kritis & habis pada Executive Overview.",
    href: "/dashboard",
    cta: "Buka Overview",
  },
  {
    step: "2. Analisis",
    desc: "Buka AI Forecast dan pilih Indomie Goreng atau Aqua 600ml dengan tren meningkat.",
    href: "/forecast",
    cta: "Buka AI Forecast",
  },
  {
    step: "3. Tindakan",
    desc: "Buka Smart Restock, jelaskan rumus Reorder Point dan Recommended Order.",
    href: "/restock",
    cta: "Buka Smart Restock",
  },
  {
    step: "4. Approval",
    desc: "Setujui rekomendasi restock untuk melihat pembaruan Incoming Stock & Activity Log.",
    href: "/restock",
    cta: "Simulasi Approval",
  },
  {
    step: "5. Pencegahan Waste",
    desc: "Buka Expiry Monitor dan aktifkan prioritas FEFO atau karantina batch kedaluwarsa.",
    href: "/expiry",
    cta: "Buka Expiry Monitor",
  },
  {
    step: "6. Dampak",
    desc: "Tutup dengan Analytics & Reports, perbandingan multi-cabang, dan ekspor CSV.",
    href: "/analytics",
    cta: "Buka Analytics",
  },
];

export default function SettingsPage() {
  const { branchId, activeBranch, branches, switchBranch, resetDemoData } =
    useSmartMart();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
          Settings & Demo Guide
        </h1>
        <p className="text-sm text-slate-500">
          Konfigurasi cabang simulasi, reset data demo lokal, dan panduan alur presentasi prototype.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Branch Configuration */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-[#14243A]" />
            <h2 className="text-base font-semibold text-slate-900">
              Cabang Simulasi Aktif
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Pilih cabang minimarket simulasi. Setiap cabang menyimpan perubahan stok dan approval secara independen di browser (`localStorage`).
          </p>

          <div className="mt-4 space-y-2">
            {branches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => switchBranch(b.id)}
                className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
                  b.id === branchId
                    ? "border-[#F58220] bg-orange-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {b.branch_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.location} • Store Manager: {b.manager}
                  </p>
                </div>
                {b.id === branchId && (
                  <span className="rounded-full bg-[#F58220] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Aktif
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Reset Demo & Info */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-[#F58220]" />
              <h2 className="text-base font-semibold text-slate-900">
                Reset Data Simulasi
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Kembalikan seluruh stok, batch kedaluwarsa, status approval restock, dan notifikasi untuk{" "}
              <strong>{activeBranch.branch_name}</strong> ke kondisi awal presentasi.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3554]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Sekarang
              </button>
              {resetDone && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Data berhasil di-reset!
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-5 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-semibold text-[#14243A]">
              <ShieldAlert className="h-4 w-4 text-[#F58220]" />
              <span>Disclaimer & Batasan Prototype (PRD v1.0)</span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed">
              <li>
                SMARTMART AI adalah konsep prototype independen untuk demonstrasi; penyebutan Alfamart hanya sebagai konteks studi kasus.
              </li>
              <li>
                Tidak ada koneksi ke sistem POS, ERP, atau database internal perusahaan.
              </li>
              <li>
                Algoritma forecasting menggunakan moving average + tren sederhana yang transparan, bukan model machine learning produksi.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Demo Scenario Guide (PRD Section 14) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Presentation className="h-4 w-4 text-[#14243A]" />
          <h2 className="text-base font-semibold text-slate-900">
            Panduan Skenario Demo (Alur Presentasi 6 Langkah)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {DEMO_SCENARIO.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#F58220]">
                  {item.step}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {item.desc}
                </p>
              </div>
              <Link
                href={item.href}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#14243A] hover:text-[#F58220]"
              >
                {item.cta}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
