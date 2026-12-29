import type { Metadata } from "next";
import "./globals.css";
import { SmartMartProvider } from "@/context/SmartMartContext";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "SMARTMART AI — Retail Inventory Intelligence Platform",
  description:
    "Prototype platform manajemen inventaris retail berbasis data: monitoring stok, AI demand forecasting, expiry monitor (FEFO), dan smart restock.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[#f4f6f9] text-slate-900">
        <SmartMartProvider>
          <AppShell>{children}</AppShell>
        </SmartMartProvider>
      </body>
    </html>
  );
}
