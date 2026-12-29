import {
  Batch,
  ExpiryStatus,
  ForecastPoint,
  ForecastSummary,
  Product,
  RestockApprovalState,
  RestockPriority,
  RestockRecommendation,
  SaleRecord,
  StockStatus,
} from "@/types/inventory";

export function formatIDR(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDateID(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr + "T00:00:00");
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getStockStatus(product: Product): StockStatus {
  if (product.current_stock <= 0) return "Out of Stock";
  if (product.current_stock <= product.safety_stock) return "Critical";
  if (product.current_stock <= product.minimum_stock) return "Low Stock";
  return "Healthy";
}

export function getDaysUntilExpiry(expiryDate: string, referenceDate: string): number {
  const exp = new Date(expiryDate + "T00:00:00").getTime();
  const ref = new Date(referenceDate + "T00:00:00").getTime();
  return Math.round((exp - ref) / (1000 * 60 * 60 * 24));
}

export function getExpiryStatus(daysUntilExpiry: number): ExpiryStatus {
  if (daysUntilExpiry < 0) return "Expired";
  if (daysUntilExpiry < 7) return "Critical";
  if (daysUntilExpiry <= 30) return "Warning";
  return "Safe";
}

export function getBatchRiskValue(batch: Batch, product: Product): number {
  return batch.quantity * product.cost_price;
}

export function getProductDailySalesMap(
  productId: string,
  sales: SaleRecord[],
  referenceDate: string,
  days = 30
): { date: string; quantity: number }[] {
  const map = new Map<string, number>();
  for (const s of sales) {
    if (s.product_id === productId) {
      map.set(s.transaction_date, (map.get(s.transaction_date) ?? 0) + s.quantity);
    }
  }

  const result: { date: string; quantity: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(referenceDate, -i);
    result.push({ date: d, quantity: map.get(d) ?? 0 });
  }
  return result;
}

export function calculateForecast(
  product: Product,
  sales: SaleRecord[],
  referenceDate: string,
  horizonDays: 7 | 14 | 30 = 14
): ForecastSummary {
  const daily = getProductDailySalesMap(product.id, sales, referenceDate, 30);
  const last7 = daily.slice(-7);
  const prev7 = daily.slice(-14, -7);
  const last14 = daily.slice(-14);

  const avg = (arr: { quantity: number }[]) =>
    arr.length === 0 ? 0 : arr.reduce((acc, x) => acc + x.quantity, 0) / arr.length;

  const avgDailySales7d = Number(avg(last7).toFixed(1));
  const prev7Avg = avg(prev7);
  const avgDailySales14d = Number(avg(last14).toFixed(1));
  const avgDailySales30d = Number(avg(daily).toFixed(1));

  let trendPercent = 0;
  if (prev7Avg > 0) {
    trendPercent = Number((((avgDailySales7d - prev7Avg) / prev7Avg) * 100).toFixed(1));
  }
  const trendDirection: "up" | "down" | "stable" =
    trendPercent > 4 ? "up" : trendPercent < -4 ? "down" : "stable";

  // Standard deviation for confidence & safety stock
  const mean = avg(last14);
  const variance =
    last14.reduce((acc, x) => acc + Math.pow(x.quantity - mean, 2), 0) /
    Math.max(1, last14.length);
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 0.5;
  const confidence = Math.max(68, Math.min(95, Math.round(96 - cv * 35)));

  // Damped trend factor per day
  const dailyGrowth = Math.max(-0.015, Math.min(0.025, trendPercent / 100 / 14));
  const baseRate = avgDailySales7d * 0.6 + avgDailySales14d * 0.4;

  const projectTotal = (days: number) => {
    let total = 0;
    for (let i = 1; i <= days; i++) {
      const dateObj = new Date(addDays(referenceDate, i) + "T00:00:00");
      const dayOfWeek = dateObj.getDay();
      const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 1.12 : 0.97;
      const val = Math.max(0, baseRate * (1 + dailyGrowth * Math.min(i, 14)) * weekendFactor);
      total += val;
    }
    return Math.round(total);
  };

  const predicted7d = projectTotal(7);
  const predicted14d = projectTotal(14);
  const predicted30d = projectTotal(30);

  const suggestedSafetyStock = Math.max(
    product.safety_stock,
    Math.ceil(stdDev * Math.sqrt(product.lead_time) * 1.3 + baseRate * 0.5)
  );

  // Build chart series: last 14 days actual + next horizonDays forecast
  const series: ForecastPoint[] = [];
  for (const d of last14) {
    series.push({
      date: d.date,
      label: d.date.slice(5),
      actual: d.quantity,
    });
  }

  // Bridge point on referenceDate
  if (series.length > 0) {
    const last = series[series.length - 1];
    last.forecast = last.actual;
  }

  for (let i = 1; i <= horizonDays; i++) {
    const dStr = addDays(referenceDate, i);
    const dateObj = new Date(dStr + "T00:00:00");
    const dayOfWeek = dateObj.getDay();
    const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 1.12 : 0.97;
    const forecastVal = Math.round(
      Math.max(0, baseRate * (1 + dailyGrowth * Math.min(i, 14)) * weekendFactor)
    );
    const band = Math.max(1, Math.round(stdDev * 1.15));
    series.push({
      date: dStr,
      label: dStr.slice(5),
      forecast: forecastVal,
      upper: forecastVal + band,
      lower: Math.max(0, forecastVal - band),
    });
  }

  return {
    product,
    avgDailySales7d,
    avgDailySales14d,
    avgDailySales30d,
    trendPercent,
    trendDirection,
    predicted7d,
    predicted14d,
    predicted30d,
    confidence,
    suggestedSafetyStock,
    series,
  };
}

export function calculateRestockRecommendation(
  product: Product,
  sales: SaleRecord[],
  referenceDate: string,
  approval?: RestockApprovalState
): RestockRecommendation | null {
  const daily14 = getProductDailySalesMap(product.id, sales, referenceDate, 14);
  const avgRaw =
    daily14.reduce((acc, x) => acc + x.quantity, 0) / Math.max(1, daily14.length);
  const avgDailySales = Math.max(1, Math.round(avgRaw));

  // Formula from PRD: Reorder Point = (Average Daily Sales * Lead Time) + Safety Stock
  const reorderPoint = avgDailySales * product.lead_time + product.safety_stock;

  // Target Stock covers Lead Time + 7-day replenishment cycle + Safety Stock
  const targetStock = Math.max(
    product.minimum_stock * 2,
    avgDailySales * (product.lead_time + 7) + product.safety_stock
  );

  // Formula from PRD: Recommended Order = max(0, Target Stock - Current Stock - Incoming Stock)
  const recommendedQuantity = Math.max(
    0,
    targetStock - product.current_stock - product.incoming_stock
  );

  const status = approval?.status ?? "Pending";

  // Show item if it needs restock OR already has an active approval/rejection decision
  if (
    recommendedQuantity === 0 &&
    product.current_stock > reorderPoint &&
    status === "Pending"
  ) {
    return null;
  }

  const effectiveQuantity = approval?.adjusted_quantity ?? recommendedQuantity;
  const estimatedCost = effectiveQuantity * product.cost_price;

  const daysOfSupply = avgDailySales > 0 ? product.current_stock / avgDailySales : 99;
  let priority: RestockPriority = "Low";
  let reason = "Stok di bawah target siklus mingguan.";

  if (product.current_stock === 0) {
    priority = "Urgent";
    reason = "Produk habis (Out of Stock) — potensi kehilangan penjualan langsung.";
  } else if (product.current_stock <= product.safety_stock || daysOfSupply < 1.2) {
    priority = "Urgent";
    reason = `Stok (${product.current_stock}) <= Safety Stock (${product.safety_stock}) atau < 1 hari suplai.`;
  } else if (product.current_stock <= reorderPoint) {
    priority = "High";
    reason = `Stok (${product.current_stock}) telah menyentuh Reorder Point (${reorderPoint}).`;
  } else if (recommendedQuantity > 0) {
    priority = "Medium";
    reason = "Pengisian stok terjadwal untuk menjaga ketersediaan 7 hari ke depan.";
  }

  return {
    id: `RST-${product.sku}`,
    product_id: product.id,
    product,
    avg_daily_sales: avgDailySales,
    reorder_point: reorderPoint,
    target_stock: targetStock,
    recommended_quantity: recommendedQuantity,
    effective_quantity: effectiveQuantity,
    estimated_cost: estimatedCost,
    priority,
    status,
    reason,
  };
}
