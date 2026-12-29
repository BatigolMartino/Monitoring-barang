"use client";

import React from "react";
import {
  ExpiryStatus,
  RestockPriority,
  RestockStatus,
  StockStatus,
} from "@/types/inventory";

type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const map: Record<StockStatus, BadgeVariant> = {
    Healthy: "success",
    "Low Stock": "warning",
    Critical: "danger",
    "Out of Stock": "danger",
  };
  return <Badge variant={map[status]}>{status}</Badge>;
}

export function ExpiryStatusBadge({ status }: { status: ExpiryStatus }) {
  const map: Record<ExpiryStatus, BadgeVariant> = {
    Safe: "success",
    Warning: "warning",
    Critical: "danger",
    Expired: "danger",
  };
  return <Badge variant={map[status]}>{status}</Badge>;
}

export function PriorityBadge({ priority }: { priority: RestockPriority }) {
  const map: Record<RestockPriority, BadgeVariant> = {
    Urgent: "danger",
    High: "warning",
    Medium: "info",
    Low: "neutral",
  };
  return <Badge variant={map[priority]}>{priority}</Badge>;
}

export function RestockStatusBadge({ status }: { status: RestockStatus }) {
  const map: Record<RestockStatus, BadgeVariant> = {
    Approved: "success",
    Pending: "warning",
    Rejected: "neutral",
  };
  return <Badge variant={map[status]}>{status}</Badge>;
}
