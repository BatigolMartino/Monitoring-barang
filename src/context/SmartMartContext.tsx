"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ActivityLog,
  Batch,
  Branch,
  NotificationItem,
  Product,
  RestockApprovalState,
  RestockRecommendation,
  SaleRecord,
} from "@/types/inventory";
import {
  BRANCHES,
  INITIAL_ACTIVITY_LOGS,
  REFERENCE_DATE,
  getInitialBatches,
  getInitialNotifications,
  getInitialProducts,
  getInitialSales,
} from "@/data/mockData";
import {
  calculateRestockRecommendation,
  getStockStatus,
} from "@/lib/calculations";

const STORAGE_KEY_PREFIX = "smartmart_ai_v1_";

interface PersistedBranchState {
  products: Product[];
  sales: SaleRecord[];
  batches: Batch[];
  restockApprovals: Record<string, RestockApprovalState>;
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
}

interface SmartMartContextValue {
  isHydrated: boolean;
  referenceDate: string;
  branchId: string;
  activeBranch: Branch;
  branches: Branch[];
  products: Product[];
  sales: SaleRecord[];
  batches: Batch[];
  restockRecommendations: RestockRecommendation[];
  notifications: NotificationItem[];
  unreadCount: number;
  activityLogs: ActivityLog[];
  switchBranch: (newBranchId: string) => void;
  adjustStock: (productId: string, delta: number, note: string) => void;
  approveRestock: (productId: string, quantity: number) => void;
  rejectRestock: (productId: string) => void;
  updateRestockQuantity: (productId: string, quantity: number) => void;
  prioritizeBatchFefo: (batchId: string) => void;
  disposeExpiredBatch: (batchId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const SmartMartContext = createContext<SmartMartContextValue | null>(null);

function buildDefaultState(branchId: string): PersistedBranchState {
  const products = getInitialProducts(branchId);
  const sales = getInitialSales(branchId);
  const batches = getInitialBatches(products);
  const notifications = getInitialNotifications(products, batches);
  return {
    products,
    sales,
    batches,
    restockApprovals: {},
    notifications,
    activityLogs: INITIAL_ACTIVITY_LOGS,
  };
}

function nowStamp(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${REFERENCE_DATE} ${hh}:${mm}`;
}

function readInitialBranchId(): string {
  if (typeof window === "undefined") return "JKT-01";
  try {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}active_branch`);
    if (saved && BRANCHES.some((b) => b.id === saved)) return saved;
  } catch {
    // ignore
  }
  return "JKT-01";
}

function readBranchState(targetBranchId: string): PersistedBranchState {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${targetBranchId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedBranchState;
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default seed
    }
  }
  return buildDefaultState(targetBranchId);
}

const emptySubscribe = () => () => {};

export function SmartMartProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [branchId, setBranchId] = useState<string>(readInitialBranchId);
  const [state, setState] = useState<PersistedBranchState>(() =>
    readBranchState(readInitialBranchId())
  );

  const loadBranchState = useCallback((targetBranchId: string) => {
    setState(readBranchState(targetBranchId));
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}active_branch`, branchId);
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${branchId}`,
        JSON.stringify(state)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [branchId, state, isHydrated]);

  const switchBranch = useCallback(
    (newBranchId: string) => {
      setBranchId(newBranchId);
      loadBranchState(newBranchId);
    },
    [loadBranchState]
  );

  const adjustStock = useCallback(
    (productId: string, delta: number, note: string) => {
      setState((prev) => {
        const target = prev.products.find((p) => p.id === productId);
        if (!target) return prev;
        const nextStock = Math.max(0, target.current_stock + delta);
        const updatedProduct: Product = { ...target, current_stock: nextStock };
        const updatedProducts = prev.products.map((p) =>
          p.id === productId ? updatedProduct : p
        );

        const logEntry: ActivityLog = {
          id: `ACT-${Date.now()}`,
          action: delta >= 0 ? "Barang Masuk (Simulasi)" : "Penjualan / Barang Keluar",
          detail: `${target.name}: ${delta >= 0 ? `+${delta}` : delta} ${target.unit} (Stok: ${target.current_stock} → ${nextStock}). ${note}`,
          timestamp: nowStamp(),
          type: delta >= 0 ? "stock_in" : "stock_out",
        };

        const nextStatus = getStockStatus(updatedProduct);
        const newNotifs = [...prev.notifications];
        if (nextStatus === "Out of Stock" || nextStatus === "Critical") {
          newNotifs.unshift({
            id: `NTF-${Date.now()}`,
            type: nextStatus === "Out of Stock" ? "out_of_stock" : "critical_stock",
            title: `${nextStatus === "Out of Stock" ? "Stok Habis" : "Stok Kritis"}: ${target.name}`,
            message: `Setelah penyesuaian (${delta >= 0 ? `+${delta}` : delta}), stok menjadi ${nextStock} ${target.unit}.`,
            product_id: target.id,
            severity: nextStatus === "Out of Stock" ? "danger" : "warning",
            read: false,
            created_at: nowStamp(),
          });
        }

        return {
          ...prev,
          products: updatedProducts,
          notifications: newNotifs,
          activityLogs: [logEntry, ...prev.activityLogs].slice(0, 30),
        };
      });
    },
    []
  );

  const approveRestock = useCallback((productId: string, quantity: number) => {
    setState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const safeQty = Math.max(0, Math.round(quantity));

      const updatedProducts = prev.products.map((p) =>
        p.id === productId
          ? { ...p, incoming_stock: p.incoming_stock + safeQty }
          : p
      );

      const logEntry: ActivityLog = {
        id: `ACT-${Date.now()}`,
        action: "Restock Disetujui",
        detail: `PO simulasi untuk ${target.name} sebanyak ${safeQty} ${target.unit} disetujui (Incoming Stock diperbarui).`,
        timestamp: nowStamp(),
        type: "restock_approved",
      };

      const notif: NotificationItem = {
        id: `NTF-${Date.now()}`,
        type: "restock",
        title: `Pengadaan Disetujui: ${target.name}`,
        message: `Order ${safeQty} ${target.unit} telah masuk ke status Incoming Stock.`,
        product_id: target.id,
        severity: "success",
        read: false,
        created_at: nowStamp(),
      };

      return {
        ...prev,
        products: updatedProducts,
        restockApprovals: {
          ...prev.restockApprovals,
          [productId]: {
            status: "Approved",
            adjusted_quantity: safeQty,
            updated_at: nowStamp(),
          },
        },
        notifications: [notif, ...prev.notifications],
        activityLogs: [logEntry, ...prev.activityLogs].slice(0, 30),
      };
    });
  }, []);

  const rejectRestock = useCallback((productId: string) => {
    setState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const logEntry: ActivityLog = {
        id: `ACT-${Date.now()}`,
        action: "Restock Ditolak",
        detail: `Rekomendasi pengadaan untuk ${target.name} ditunda/ditolak oleh pengguna.`,
        timestamp: nowStamp(),
        type: "restock_rejected",
      };
      return {
        ...prev,
        restockApprovals: {
          ...prev.restockApprovals,
          [productId]: {
            ...prev.restockApprovals[productId],
            status: "Rejected",
            updated_at: nowStamp(),
          },
        },
        activityLogs: [logEntry, ...prev.activityLogs].slice(0, 30),
      };
    });
  }, []);

  const updateRestockQuantity = useCallback((productId: string, quantity: number) => {
    setState((prev) => ({
      ...prev,
      restockApprovals: {
        ...prev.restockApprovals,
        [productId]: {
          status: prev.restockApprovals[productId]?.status ?? "Pending",
          adjusted_quantity: Math.max(0, Math.round(quantity)),
          updated_at: nowStamp(),
        },
      },
    }));
  }, []);

  const prioritizeBatchFefo = useCallback((batchId: string) => {
    setState((prev) => {
      const batch = prev.batches.find((b) => b.id === batchId);
      if (!batch) return prev;
      const prod = prev.products.find((p) => p.id === batch.product_id);
      const logEntry: ActivityLog = {
        id: `ACT-${Date.now()}`,
        action: "Prioritas FEFO Diaktifkan",
        detail: `Batch ${batch.batch_code} (${prod?.name ?? batch.product_id}) dipindahkan ke rak depan / promo cepat.`,
        timestamp: nowStamp(),
        type: "fefo_action",
      };
      return {
        ...prev,
        batches: prev.batches.map((b) =>
          b.id === batchId ? { ...b, fefo_prioritized: true } : b
        ),
        activityLogs: [logEntry, ...prev.activityLogs].slice(0, 30),
      };
    });
  }, []);

  const disposeExpiredBatch = useCallback((batchId: string) => {
    setState((prev) => {
      const batch = prev.batches.find((b) => b.id === batchId);
      if (!batch) return prev;
      const prod = prev.products.find((p) => p.id === batch.product_id);
      const updatedProducts = prev.products.map((p) =>
        p.id === batch.product_id
          ? { ...p, current_stock: Math.max(0, p.current_stock - batch.quantity) }
          : p
      );
      const logEntry: ActivityLog = {
        id: `ACT-${Date.now()}`,
        action: "Karantina Batch Kedaluwarsa",
        detail: `Batch ${batch.batch_code} (${batch.quantity} unit ${prod?.name ?? ""}) ditarik dari rak.`,
        timestamp: nowStamp(),
        type: "fefo_action",
      };
      return {
        ...prev,
        products: updatedProducts,
        batches: prev.batches.filter((b) => b.id !== batchId),
        activityLogs: [logEntry, ...prev.activityLogs].slice(0, 30),
      };
    });
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildDefaultState(branchId);
    setState(fresh);
    try {
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${branchId}`,
        JSON.stringify(fresh)
      );
    } catch {
      // ignore
    }
  }, [branchId]);

  const activeBranch = useMemo(
    () => BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0],
    [branchId]
  );

  const restockRecommendations = useMemo(() => {
    const list: RestockRecommendation[] = [];
    for (const p of state.products) {
      const rec = calculateRestockRecommendation(
        p,
        state.sales,
        REFERENCE_DATE,
        state.restockApprovals[p.id]
      );
      if (rec) list.push(rec);
    }
    const orderMap = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
    return list.sort((a, b) => orderMap[a.priority] - orderMap[b.priority]);
  }, [state.products, state.sales, state.restockApprovals]);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const value: SmartMartContextValue = {
    isHydrated,
    referenceDate: REFERENCE_DATE,
    branchId,
    activeBranch,
    branches: BRANCHES,
    products: state.products,
    sales: state.sales,
    batches: state.batches,
    restockRecommendations,
    notifications: state.notifications,
    unreadCount,
    activityLogs: state.activityLogs,
    switchBranch,
    adjustStock,
    approveRestock,
    rejectRestock,
    updateRestockQuantity,
    prioritizeBatchFefo,
    disposeExpiredBatch,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };

  return (
    <SmartMartContext.Provider value={value}>
      {children}
    </SmartMartContext.Provider>
  );
}

export function useSmartMart(): SmartMartContextValue {
  const ctx = useContext(SmartMartContext);
  if (!ctx) {
    throw new Error("useSmartMart must be used within SmartMartProvider");
  }
  return ctx;
}
