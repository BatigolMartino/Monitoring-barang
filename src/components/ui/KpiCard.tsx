"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: "navy" | "orange" | "green" | "amber" | "red";
  badge?: string;
}

const TONE_MAP = {
  navy: {
    icon: "bg-gradient-to-br from-[#14243A] to-[#243E63] text-white shadow-sm",
    accent: "bg-[#14243A]",
    pill: "bg-slate-100 text-slate-700",
  },
  orange: {
    icon: "bg-gradient-to-br from-[#F58220] to-[#EA580C] text-white shadow-sm",
    accent: "bg-[#F58220]",
    pill: "bg-orange-50 text-orange-700",
  },
  green: {
    icon: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm",
    accent: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700",
  },
  amber: {
    icon: "bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-sm",
    accent: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700",
  },
  red: {
    icon: "bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-sm",
    accent: "bg-red-500",
    pill: "bg-red-50 text-red-700",
  },
};

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "navy",
  badge,
}: KpiCardProps) {
  const styles = TONE_MAP[tone];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className={`absolute top-0 right-0 left-0 h-1 ${styles.accent} opacity-90`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {title}
            </p>
            {badge && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles.pill}`}>
                {badge}
              </span>
            )}
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${styles.icon}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
