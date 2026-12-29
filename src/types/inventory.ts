export type ProductCategory =
  | "Makanan"
  | "Minuman"
  | "Personal Care"
  | "Household"
  | "Snack"
  | "Dairy"
  | "Instant Food";

export type StockStatus = "Healthy" | "Low Stock" | "Critical" | "Out of Stock";

export type ExpiryStatus = "Expired" | "Critical" | "Warning" | "Safe";

export type RestockPriority = "Urgent" | "High" | "Medium" | "Low";

export type RestockStatus = "Pending" | "Approved" | "Rejected";

export type NotificationType =
  | "critical_stock"
  | "out_of_stock"
  | "expiring_soon"
  | "demand_surge"
  | "restock";

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  selling_price: number;
  cost_price: number;
  current_stock: number;
  minimum_stock: number;
  lead_time: number; // in days
  safety_stock: number;
  incoming_stock: number;
  location: string;
  unit: string;
}

export interface SaleRecord {
  id: string;
  product_id: string;
  quantity: number;
  transaction_date: string; // YYYY-MM-DD
}

export interface Batch {
  id: string;
  product_id: string;
  batch_code: string;
  quantity: number;
  expiry_date: string; // YYYY-MM-DD
  received_date: string; // YYYY-MM-DD
  location: string;
  fefo_prioritized?: boolean;
}

export interface RestockApprovalState {
  status: RestockStatus;
  adjusted_quantity?: number;
  updated_at?: string;
}

export interface RestockRecommendation {
  id: string;
  product_id: string;
  product: Product;
  avg_daily_sales: number;
  reorder_point: number;
  target_stock: number;
  recommended_quantity: number;
  effective_quantity: number;
  estimated_cost: number;
  priority: RestockPriority;
  status: RestockStatus;
  reason: string;
}

export interface Branch {
  id: string;
  branch_name: string;
  location: string;
  manager: string;
  stock_multiplier: number;
  sales_multiplier: number;
  stockout_rate: number;
  turnover_rate: number;
  expiry_risk_rate: number;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  product_id?: string;
  severity: "danger" | "warning" | "info" | "success";
  read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  type: "stock_in" | "stock_out" | "restock_approved" | "restock_rejected" | "fefo_action" | "system";
}

export interface ForecastPoint {
  date: string;
  label: string;
  actual?: number;
  forecast?: number;
  upper?: number;
  lower?: number;
}

export interface ForecastSummary {
  product: Product;
  avgDailySales7d: number;
  avgDailySales14d: number;
  avgDailySales30d: number;
  trendPercent: number;
  trendDirection: "up" | "down" | "stable";
  predicted7d: number;
  predicted14d: number;
  predicted30d: number;
  confidence: number;
  suggestedSafetyStock: number;
  series: ForecastPoint[];
}
