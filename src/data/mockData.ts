import {
  ActivityLog,
  Batch,
  Branch,
  NotificationItem,
  Product,
  SaleRecord,
} from "@/types/inventory";
import {
  addDays,
  getDaysUntilExpiry,
  getExpiryStatus,
  getStockStatus,
} from "@/lib/calculations";

export const REFERENCE_DATE = "2026-12-29";

export const BRANCHES: Branch[] = [
  {
    id: "JKT-01",
    branch_name: "Alfamart Kemang Raya (Demo)",
    location: "Jakarta Selatan",
    manager: "Budi Santoso",
    stock_multiplier: 1.0,
    sales_multiplier: 1.0,
    stockout_rate: 4.8,
    turnover_rate: 6.4,
    expiry_risk_rate: 3.1,
  },
  {
    id: "BDG-01",
    branch_name: "Alfamart Dago Atas (Demo)",
    location: "Bandung",
    manager: "Siti Rahmawati",
    stock_multiplier: 0.85,
    sales_multiplier: 0.9,
    stockout_rate: 3.2,
    turnover_rate: 7.1,
    expiry_risk_rate: 2.4,
  },
  {
    id: "SBY-01",
    branch_name: "Alfamart Gubeng Kertajaya (Demo)",
    location: "Surabaya",
    manager: "Andi Wijaya",
    stock_multiplier: 1.15,
    sales_multiplier: 1.12,
    stockout_rate: 6.1,
    turnover_rate: 5.8,
    expiry_risk_rate: 4.5,
  },
  {
    id: "YGY-01",
    branch_name: "Alfamart Malioboro (Demo)",
    location: "Yogyakarta",
    manager: "Dewi Lestari",
    stock_multiplier: 0.78,
    sales_multiplier: 0.82,
    stockout_rate: 2.7,
    turnover_rate: 7.6,
    expiry_risk_rate: 1.9,
  },
];

interface ProductSeed {
  id: string;
  sku: string;
  name: string;
  category: Product["category"];
  selling_price: number;
  cost_price: number;
  current_stock: number;
  minimum_stock: number;
  lead_time: number;
  safety_stock: number;
  location: string;
  unit: string;
  baseDailySales: number;
  trendSlope: number; // positive = growing demand
}

const PRODUCT_SEEDS: ProductSeed[] = [
  // Instant Food (6)
  {
    id: "p-01",
    sku: "SKU-1001",
    name: "Indomie Goreng Original 85g",
    category: "Instant Food",
    selling_price: 3200,
    cost_price: 2650,
    current_stock: 10,
    minimum_stock: 30,
    lead_time: 2,
    safety_stock: 10,
    location: "Rak A1",
    unit: "pcs",
    baseDailySales: 20,
    trendSlope: 0.35,
  },
  {
    id: "p-02",
    sku: "SKU-1002",
    name: "Indomie Soto Mie 70g",
    category: "Instant Food",
    selling_price: 3100,
    cost_price: 2550,
    current_stock: 48,
    minimum_stock: 24,
    lead_time: 2,
    safety_stock: 12,
    location: "Rak A1",
    unit: "pcs",
    baseDailySales: 14,
    trendSlope: 0.05,
  },
  {
    id: "p-03",
    sku: "SKU-1003",
    name: "Mie Sedaap Goreng 90g",
    category: "Instant Food",
    selling_price: 3100,
    cost_price: 2500,
    current_stock: 18,
    minimum_stock: 25,
    lead_time: 2,
    safety_stock: 10,
    location: "Rak A2",
    unit: "pcs",
    baseDailySales: 12,
    trendSlope: 0.12,
  },
  {
    id: "p-04",
    sku: "SKU-1004",
    name: "Pop Mie Ayam Bawang Cup 75g",
    category: "Instant Food",
    selling_price: 5800,
    cost_price: 4600,
    current_stock: 0,
    minimum_stock: 18,
    lead_time: 3,
    safety_stock: 8,
    location: "Rak A2",
    unit: "cup",
    baseDailySales: 9,
    trendSlope: 0.2,
  },
  {
    id: "p-05",
    sku: "SKU-1005",
    name: "Super Bubur Ayam Instan 45g",
    category: "Instant Food",
    selling_price: 3500,
    cost_price: 2700,
    current_stock: 36,
    minimum_stock: 15,
    lead_time: 2,
    safety_stock: 6,
    location: "Rak A3",
    unit: "pcs",
    baseDailySales: 5,
    trendSlope: 0.0,
  },
  {
    id: "p-06",
    sku: "SKU-1006",
    name: "Samyang Buldak Carbonara 130g",
    category: "Instant Food",
    selling_price: 21500,
    cost_price: 17500,
    current_stock: 72,
    minimum_stock: 12,
    lead_time: 4,
    safety_stock: 5,
    location: "Rak A3",
    unit: "pcs",
    baseDailySales: 3,
    trendSlope: -0.05,
  },

  // Minuman (7)
  {
    id: "p-07",
    sku: "SKU-2001",
    name: "Aqua Air Mineral 600ml",
    category: "Minuman",
    selling_price: 4000,
    cost_price: 2800,
    current_stock: 14,
    minimum_stock: 48,
    lead_time: 1,
    safety_stock: 20,
    location: "Chiller B1",
    unit: "btl",
    baseDailySales: 32,
    trendSlope: 0.45,
  },
  {
    id: "p-08",
    sku: "SKU-2002",
    name: "Teh Botol Sosro Kotak 250ml",
    category: "Minuman",
    selling_price: 4200,
    cost_price: 3200,
    current_stock: 65,
    minimum_stock: 30,
    lead_time: 2,
    safety_stock: 12,
    location: "Chiller B1",
    unit: "kotak",
    baseDailySales: 16,
    trendSlope: 0.08,
  },
  {
    id: "p-09",
    sku: "SKU-2003",
    name: "Pocari Sweat 500ml",
    category: "Minuman",
    selling_price: 8500,
    cost_price: 6700,
    current_stock: 9,
    minimum_stock: 20,
    lead_time: 2,
    safety_stock: 10,
    location: "Chiller B2",
    unit: "btl",
    baseDailySales: 11,
    trendSlope: 0.25,
  },
  {
    id: "p-10",
    sku: "SKU-2004",
    name: "Le Minerale 600ml",
    category: "Minuman",
    selling_price: 3800,
    cost_price: 2600,
    current_stock: 84,
    minimum_stock: 36,
    lead_time: 1,
    safety_stock: 15,
    location: "Rak B1",
    unit: "btl",
    baseDailySales: 24,
    trendSlope: 0.1,
  },
  {
    id: "p-11",
    sku: "SKU-2005",
    name: "Kopiko 78°C Coffee Latte 240ml",
    category: "Minuman",
    selling_price: 6900,
    cost_price: 5200,
    current_stock: 22,
    minimum_stock: 20,
    lead_time: 2,
    safety_stock: 8,
    location: "Chiller B2",
    unit: "btl",
    baseDailySales: 10,
    trendSlope: 0.18,
  },
  {
    id: "p-12",
    sku: "SKU-2006",
    name: "Floridina Orange 350ml",
    category: "Minuman",
    selling_price: 3800,
    cost_price: 2900,
    current_stock: 110,
    minimum_stock: 24,
    lead_time: 2,
    safety_stock: 10,
    location: "Chiller B3",
    unit: "btl",
    baseDailySales: 8,
    trendSlope: -0.08,
  },
  {
    id: "p-13",
    sku: "SKU-2007",
    name: "Good Day Cappuccino 250ml",
    category: "Minuman",
    selling_price: 6500,
    cost_price: 4900,
    current_stock: 0,
    minimum_stock: 20,
    lead_time: 2,
    safety_stock: 8,
    location: "Chiller B2",
    unit: "btl",
    baseDailySales: 12,
    trendSlope: 0.22,
  },

  // Dairy (6)
  {
    id: "p-14",
    sku: "SKU-3001",
    name: "Ultra Milk Full Cream 1L",
    category: "Dairy",
    selling_price: 21500,
    cost_price: 17800,
    current_stock: 12,
    minimum_stock: 18,
    lead_time: 2,
    safety_stock: 8,
    location: "Chiller C1",
    unit: "kotak",
    baseDailySales: 10,
    trendSlope: 0.3,
  },
  {
    id: "p-15",
    sku: "SKU-3002",
    name: "Ultra Milk Cokelat 250ml",
    category: "Dairy",
    selling_price: 6800,
    cost_price: 5300,
    current_stock: 42,
    minimum_stock: 24,
    lead_time: 2,
    safety_stock: 10,
    location: "Chiller C1",
    unit: "kotak",
    baseDailySales: 15,
    trendSlope: 0.1,
  },
  {
    id: "p-16",
    sku: "SKU-3003",
    name: "Yakult Probiotic Pack (5x65ml)",
    category: "Dairy",
    selling_price: 10500,
    cost_price: 8600,
    current_stock: 16,
    minimum_stock: 15,
    lead_time: 2,
    safety_stock: 6,
    location: "Chiller C2",
    unit: "pack",
    baseDailySales: 9,
    trendSlope: 0.12,
  },
  {
    id: "p-17",
    sku: "SKU-3004",
    name: "Cimory Yogurt Drink Strawberry 240ml",
    category: "Dairy",
    selling_price: 9500,
    cost_price: 7500,
    current_stock: 28,
    minimum_stock: 16,
    lead_time: 2,
    safety_stock: 7,
    location: "Chiller C2",
    unit: "btl",
    baseDailySales: 8,
    trendSlope: 0.05,
  },
  {
    id: "p-18",
    sku: "SKU-3005",
    name: "Bear Brand Susu Steril 189ml",
    category: "Dairy",
    selling_price: 10800,
    cost_price: 8900,
    current_stock: 8,
    minimum_stock: 24,
    lead_time: 2,
    safety_stock: 10,
    location: "Rak C1",
    unit: "kaleng",
    baseDailySales: 14,
    trendSlope: 0.28,
  },
  {
    id: "p-19",
    sku: "SKU-3006",
    name: "Kraft Cheddar Keju 160g",
    category: "Dairy",
    selling_price: 24500,
    cost_price: 19800,
    current_stock: 54,
    minimum_stock: 10,
    lead_time: 3,
    safety_stock: 4,
    location: "Chiller C3",
    unit: "box",
    baseDailySales: 3,
    trendSlope: -0.02,
  },

  // Makanan (6)
  {
    id: "p-20",
    sku: "SKU-4001",
    name: "Sari Roti Tawar Kupas 200g",
    category: "Makanan",
    selling_price: 14500,
    cost_price: 11200,
    current_stock: 14,
    minimum_stock: 15,
    lead_time: 1,
    safety_stock: 6,
    location: "Rak D1",
    unit: "bks",
    baseDailySales: 12,
    trendSlope: 0.1,
  },
  {
    id: "p-21",
    sku: "SKU-4002",
    name: "Sari Roti Sobek Cokelat Keju",
    category: "Makanan",
    selling_price: 18500,
    cost_price: 14500,
    current_stock: 11,
    minimum_stock: 12,
    lead_time: 1,
    safety_stock: 5,
    location: "Rak D1",
    unit: "bks",
    baseDailySales: 9,
    trendSlope: 0.08,
  },
  {
    id: "p-22",
    sku: "SKU-4003",
    name: "Beras Ramos Setra 5kg",
    category: "Makanan",
    selling_price: 74500,
    cost_price: 66000,
    current_stock: 22,
    minimum_stock: 10,
    lead_time: 3,
    safety_stock: 5,
    location: "Gudang E1",
    unit: "sak",
    baseDailySales: 4,
    trendSlope: 0.05,
  },
  {
    id: "p-23",
    sku: "SKU-4004",
    name: "Minyak Goreng Bimoli 2L",
    category: "Makanan",
    selling_price: 38500,
    cost_price: 34000,
    current_stock: 7,
    minimum_stock: 15,
    lead_time: 3,
    safety_stock: 7,
    location: "Rak D2",
    unit: "pouch",
    baseDailySales: 9,
    trendSlope: 0.2,
  },
  {
    id: "p-24",
    sku: "SKU-4005",
    name: "Gulaku Tebu Premium 1kg",
    category: "Makanan",
    selling_price: 17500,
    cost_price: 14800,
    current_stock: 32,
    minimum_stock: 14,
    lead_time: 2,
    safety_stock: 6,
    location: "Rak D2",
    unit: "bks",
    baseDailySales: 6,
    trendSlope: 0.04,
  },
  {
    id: "p-25",
    sku: "SKU-4006",
    name: "Kecap Manis Bango 520ml",
    category: "Makanan",
    selling_price: 24900,
    cost_price: 20500,
    current_stock: 25,
    minimum_stock: 12,
    lead_time: 2,
    safety_stock: 5,
    location: "Rak D3",
    unit: "pouch",
    baseDailySales: 5,
    trendSlope: 0.02,
  },

  // Snack (6)
  {
    id: "p-26",
    sku: "SKU-5001",
    name: "Chitato Sapi Panggang 68g",
    category: "Snack",
    selling_price: 11500,
    cost_price: 8900,
    current_stock: 9,
    minimum_stock: 20,
    lead_time: 2,
    safety_stock: 9,
    location: "Rak F1",
    unit: "bks",
    baseDailySales: 13,
    trendSlope: 0.28,
  },
  {
    id: "p-27",
    sku: "SKU-5002",
    name: "Oreo Vanilla Cream 119.6g",
    category: "Snack",
    selling_price: 9800,
    cost_price: 7600,
    current_stock: 38,
    minimum_stock: 18,
    lead_time: 2,
    safety_stock: 8,
    location: "Rak F1",
    unit: "bks",
    baseDailySales: 10,
    trendSlope: 0.06,
  },
  {
    id: "p-28",
    sku: "SKU-5003",
    name: "SilverQueen Chunky Bar 95g",
    category: "Snack",
    selling_price: 26500,
    cost_price: 21000,
    current_stock: 19,
    minimum_stock: 12,
    lead_time: 3,
    safety_stock: 5,
    location: "Rak Kasir",
    unit: "pcs",
    baseDailySales: 6,
    trendSlope: 0.15,
  },
  {
    id: "p-29",
    sku: "SKU-5004",
    name: "Beng-Beng Wafer Caramel 25g",
    category: "Snack",
    selling_price: 2500,
    cost_price: 1850,
    current_stock: 95,
    minimum_stock: 30,
    lead_time: 2,
    safety_stock: 12,
    location: "Rak Kasir",
    unit: "pcs",
    baseDailySales: 18,
    trendSlope: 0.04,
  },
  {
    id: "p-30",
    sku: "SKU-5005",
    name: "Taro Net Seaweed 62g",
    category: "Snack",
    selling_price: 8900,
    cost_price: 6800,
    current_stock: 15,
    minimum_stock: 16,
    lead_time: 2,
    safety_stock: 6,
    location: "Rak F2",
    unit: "bks",
    baseDailySales: 7,
    trendSlope: 0.05,
  },
  {
    id: "p-31",
    sku: "SKU-5006",
    name: "Pocky Chocolate 47g",
    category: "Snack",
    selling_price: 8500,
    cost_price: 6500,
    current_stock: 64,
    minimum_stock: 14,
    lead_time: 3,
    safety_stock: 5,
    location: "Rak F2",
    unit: "box",
    baseDailySales: 4,
    trendSlope: -0.04,
  },

  // Personal Care (6)
  {
    id: "p-32",
    sku: "SKU-6001",
    name: "Pepsodent White Pasta Gigi 190g",
    category: "Personal Care",
    selling_price: 16900,
    cost_price: 13200,
    current_stock: 27,
    minimum_stock: 14,
    lead_time: 3,
    safety_stock: 6,
    location: "Rak G1",
    unit: "tube",
    baseDailySales: 6,
    trendSlope: 0.03,
  },
  {
    id: "p-33",
    sku: "SKU-6002",
    name: "Lifebuoy Sabun Cair Total 10 400ml",
    category: "Personal Care",
    selling_price: 24500,
    cost_price: 19400,
    current_stock: 8,
    minimum_stock: 15,
    lead_time: 3,
    safety_stock: 6,
    location: "Rak G1",
    unit: "pouch",
    baseDailySales: 7,
    trendSlope: 0.14,
  },
  {
    id: "p-34",
    sku: "SKU-6003",
    name: "Sunsilk Shampoo Black Shine 160ml",
    category: "Personal Care",
    selling_price: 22900,
    cost_price: 18000,
    current_stock: 24,
    minimum_stock: 12,
    lead_time: 3,
    safety_stock: 5,
    location: "Rak G2",
    unit: "btl",
    baseDailySales: 5,
    trendSlope: 0.02,
  },
  {
    id: "p-35",
    sku: "SKU-6004",
    name: "Garnier Micellar Water Pink 125ml",
    category: "Personal Care",
    selling_price: 34500,
    cost_price: 27500,
    current_stock: 45,
    minimum_stock: 10,
    lead_time: 4,
    safety_stock: 4,
    location: "Rak G3",
    unit: "btl",
    baseDailySales: 3,
    trendSlope: 0.0,
  },
  {
    id: "p-36",
    sku: "SKU-6005",
    name: "Rexona Men Ice Cool Roll On 45ml",
    category: "Personal Care",
    selling_price: 19900,
    cost_price: 15600,
    current_stock: 13,
    minimum_stock: 12,
    lead_time: 3,
    safety_stock: 5,
    location: "Rak G2",
    unit: "btl",
    baseDailySales: 4,
    trendSlope: 0.08,
  },
  {
    id: "p-37",
    sku: "SKU-6006",
    name: "Paseo Facial Tissue Soft Pack 250s",
    category: "Personal Care",
    selling_price: 14900,
    cost_price: 11500,
    current_stock: 5,
    minimum_stock: 20,
    lead_time: 2,
    safety_stock: 8,
    location: "Rak G4",
    unit: "pack",
    baseDailySales: 11,
    trendSlope: 0.2,
  },

  // Household (5)
  {
    id: "p-38",
    sku: "SKU-7001",
    name: "Rinso Anti Noda Molto 770g",
    category: "Household",
    selling_price: 26500,
    cost_price: 21500,
    current_stock: 19,
    minimum_stock: 14,
    lead_time: 3,
    safety_stock: 6,
    location: "Rak H1",
    unit: "bks",
    baseDailySales: 6,
    trendSlope: 0.05,
  },
  {
    id: "p-39",
    sku: "SKU-7002",
    name: "Sunlight Jeruk Nipis Refill 650ml",
    category: "Household",
    selling_price: 15900,
    cost_price: 12600,
    current_stock: 6,
    minimum_stock: 18,
    lead_time: 2,
    safety_stock: 8,
    location: "Rak H1",
    unit: "pouch",
    baseDailySales: 9,
    trendSlope: 0.16,
  },
  {
    id: "p-40",
    sku: "SKU-7003",
    name: "Baygon Aerosol Lavender 600ml",
    category: "Household",
    selling_price: 42500,
    cost_price: 34800,
    current_stock: 34,
    minimum_stock: 10,
    lead_time: 3,
    safety_stock: 4,
    location: "Rak H2",
    unit: "kaleng",
    baseDailySales: 3,
    trendSlope: 0.0,
  },
  {
    id: "p-41",
    sku: "SKU-7004",
    name: "Wipol Karbol Cemara 750ml",
    category: "Household",
    selling_price: 18900,
    cost_price: 15100,
    current_stock: 28,
    minimum_stock: 12,
    lead_time: 3,
    safety_stock: 5,
    location: "Rak H2",
    unit: "pouch",
    baseDailySales: 4,
    trendSlope: 0.03,
  },
  {
    id: "p-42",
    sku: "SKU-7005",
    name: "Stella Air Freshener All In One 42g",
    category: "Household",
    selling_price: 13500,
    cost_price: 10400,
    current_stock: 58,
    minimum_stock: 10,
    lead_time: 4,
    safety_stock: 4,
    location: "Rak H3",
    unit: "pcs",
    baseDailySales: 2,
    trendSlope: -0.05,
  },
];

export function getInitialProducts(branchId = "JKT-01"): Product[] {
  const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0];
  const mult = branch.stock_multiplier;

  return PRODUCT_SEEDS.map((seed, idx) => {
    // Keep JKT-01 exact to PRD example values
    const adjustedStock =
      branchId === "JKT-01"
        ? seed.current_stock
        : seed.current_stock === 0
          ? 0
          : Math.max(1, Math.round(seed.current_stock * mult + ((idx % 3) - 1)));

    return {
      id: seed.id,
      sku: seed.sku,
      name: seed.name,
      category: seed.category,
      selling_price: seed.selling_price,
      cost_price: seed.cost_price,
      current_stock: adjustedStock,
      minimum_stock: seed.minimum_stock,
      lead_time: seed.lead_time,
      safety_stock: seed.safety_stock,
      incoming_stock: 0,
      location: seed.location,
      unit: seed.unit,
    };
  });
}

// Deterministic pseudo-random helper so data is consistent across renders
function seededNoise(seedNum: number): number {
  const x = Math.sin(seedNum * 9999.13) * 10000;
  return x - Math.floor(x);
}

export function getInitialSales(branchId = "JKT-01"): SaleRecord[] {
  const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0];
  const mult = branch.sales_multiplier;
  const records: SaleRecord[] = [];
  let counter = 1;

  PRODUCT_SEEDS.forEach((seed, pIdx) => {
    for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
      const dateStr = addDays(REFERENCE_DATE, -dayOffset);
      const dObj = new Date(dateStr + "T00:00:00");
      const dow = dObj.getDay();
      const weekendBoost = dow === 0 || dow === 6 ? 1.18 : 0.96;

      // Apply trend over the 30-day window
      const dayProgress = 29 - dayOffset; // 0 -> 29
      const trendFactor = 1 + (seed.trendSlope * (dayProgress - 14)) / 30;

      const noise = (seededNoise(pIdx * 100 + dayOffset) - 0.5) * 0.28;
      const qty = Math.max(
        1,
        Math.round(seed.baseDailySales * mult * weekendBoost * trendFactor * (1 + noise))
      );

      records.push({
        id: `SL-${counter++}`,
        product_id: seed.id,
        quantity: qty,
        transaction_date: dateStr,
      });
    }
  });

  return records;
}

export function getInitialBatches(products: Product[]): Batch[] {
  const findProd = (id: string) => products.find((p) => p.id === id);

  const specs: {
    id: string;
    product_id: string;
    batch_code: string;
    quantity: number;
    daysUntilExpiry: number;
    receivedDaysAgo: number;
  }[] = [
    // Expired (< 0 days)
    {
      id: "B-001",
      product_id: "p-20",
      batch_code: "SR-2612-A",
      quantity: 4,
      daysUntilExpiry: -2,
      receivedDaysAgo: 8,
    },
    {
      id: "B-002",
      product_id: "p-17",
      batch_code: "CM-2611-C",
      quantity: 6,
      daysUntilExpiry: -1,
      receivedDaysAgo: 21,
    },
    // Critical (< 7 days)
    {
      id: "B-003",
      product_id: "p-20",
      batch_code: "SR-2612-B",
      quantity: 10,
      daysUntilExpiry: 2,
      receivedDaysAgo: 4,
    },
    {
      id: "B-004",
      product_id: "p-21",
      batch_code: "SR-2612-K",
      quantity: 11,
      daysUntilExpiry: 3,
      receivedDaysAgo: 3,
    },
    {
      id: "B-005",
      product_id: "p-16",
      batch_code: "YK-2612-01",
      quantity: 16,
      daysUntilExpiry: 5,
      receivedDaysAgo: 18,
    },
    {
      id: "B-006",
      product_id: "p-14",
      batch_code: "UM-2610-F",
      quantity: 5,
      daysUntilExpiry: 6,
      receivedDaysAgo: 60,
    },
    // Warning (7 - 30 days)
    {
      id: "B-007",
      product_id: "p-17",
      batch_code: "CM-2612-D",
      quantity: 22,
      daysUntilExpiry: 11,
      receivedDaysAgo: 12,
    },
    {
      id: "B-008",
      product_id: "p-15",
      batch_code: "UM-2611-C",
      quantity: 18,
      daysUntilExpiry: 14,
      receivedDaysAgo: 45,
    },
    {
      id: "B-009",
      product_id: "p-28",
      batch_code: "SQ-2609-M",
      quantity: 19,
      daysUntilExpiry: 19,
      receivedDaysAgo: 90,
    },
    {
      id: "B-010",
      product_id: "p-12",
      batch_code: "FL-2610-R",
      quantity: 35,
      daysUntilExpiry: 24,
      receivedDaysAgo: 70,
    },
    {
      id: "B-011",
      product_id: "p-01",
      batch_code: "IM-2610-X",
      quantity: 10,
      daysUntilExpiry: 28,
      receivedDaysAgo: 80,
    },
    // Safe (> 30 days)
    {
      id: "B-012",
      product_id: "p-14",
      batch_code: "UM-2612-N",
      quantity: 7,
      daysUntilExpiry: 68,
      receivedDaysAgo: 10,
    },
    {
      id: "B-013",
      product_id: "p-15",
      batch_code: "UM-2612-N2",
      quantity: 24,
      daysUntilExpiry: 85,
      receivedDaysAgo: 8,
    },
    {
      id: "B-014",
      product_id: "p-08",
      batch_code: "TB-2611-A",
      quantity: 65,
      daysUntilExpiry: 120,
      receivedDaysAgo: 15,
    },
    {
      id: "B-015",
      product_id: "p-18",
      batch_code: "BB-2611-Z",
      quantity: 8,
      daysUntilExpiry: 165,
      receivedDaysAgo: 20,
    },
    {
      id: "B-016",
      product_id: "p-19",
      batch_code: "KR-2611-P",
      quantity: 54,
      daysUntilExpiry: 140,
      receivedDaysAgo: 25,
    },
    {
      id: "B-017",
      product_id: "p-27",
      batch_code: "OR-2611-V",
      quantity: 38,
      daysUntilExpiry: 190,
      receivedDaysAgo: 14,
    },
  ];

  return specs
    .map((s): Batch | null => {
      const prod = findProd(s.product_id);
      if (!prod) return null;
      return {
        id: s.id,
        product_id: s.product_id,
        batch_code: s.batch_code,
        quantity: s.quantity,
        expiry_date: addDays(REFERENCE_DATE, s.daysUntilExpiry),
        received_date: addDays(REFERENCE_DATE, -s.receivedDaysAgo),
        location: prod.location,
        fefo_prioritized: false,
      };
    })
    .filter((b): b is Batch => b !== null);
}

export function getInitialNotifications(
  products: Product[],
  batches: Batch[]
): NotificationItem[] {
  const notifs: NotificationItem[] = [];
  let idx = 1;

  for (const p of products) {
    const status = getStockStatus(p);
    if (status === "Out of Stock") {
      notifs.push({
        id: `NTF-${idx++}`,
        type: "out_of_stock",
        title: `Stok Habis: ${p.name}`,
        message: `SKU ${p.sku} di ${p.location} telah mencapai 0 ${p.unit}. Segera lakukan pengadaan darurat.`,
        product_id: p.id,
        severity: "danger",
        read: false,
        created_at: `${REFERENCE_DATE} 08:15`,
      });
    } else if (status === "Critical") {
      notifs.push({
        id: `NTF-${idx++}`,
        type: "critical_stock",
        title: `Stok Kritis: ${p.name}`,
        message: `Sisa stok ${p.current_stock} ${p.unit} (<= safety stock ${p.safety_stock}). Direkomendasikan restock segera.`,
        product_id: p.id,
        severity: "warning",
        read: false,
        created_at: `${REFERENCE_DATE} 08:45`,
      });
    }
  }

  for (const b of batches) {
    const days = getDaysUntilExpiry(b.expiry_date, REFERENCE_DATE);
    const expStatus = getExpiryStatus(days);
    const prod = products.find((p) => p.id === b.product_id);
    if (!prod) continue;
    if (expStatus === "Expired" || expStatus === "Critical") {
      notifs.push({
        id: `NTF-${idx++}`,
        type: "expiring_soon",
        title:
          expStatus === "Expired"
            ? `Batch Kedaluwarsa: ${prod.name}`
            : `Mendekati Kedaluwarsa (${days} hari): ${prod.name}`,
        message: `Batch ${b.batch_code} (${b.quantity} ${prod.unit}) di ${b.location} memerlukan tindakan ${expStatus === "Expired" ? "karantina & write-off" : "prioritas FEFO / diskon cepat"}.`,
        product_id: prod.id,
        severity: expStatus === "Expired" ? "danger" : "warning",
        read: false,
        created_at: `${REFERENCE_DATE} 09:05`,
      });
    }
  }

  notifs.push({
    id: `NTF-${idx++}`,
    type: "demand_surge",
    title: "Lonjakan Permintaan Terdeteksi: Indomie Goreng & Aqua 600ml",
    message:
      "Moving average 7 hari meningkat >12% dibanding minggu sebelumnya. Pertimbangkan penyesuaian safety stock.",
    product_id: "p-01",
    severity: "info",
    read: false,
    created_at: `${REFERENCE_DATE} 09:30`,
  });

  notifs.push({
    id: `NTF-${idx++}`,
    type: "restock",
    title: "Rekomendasi Smart Restock Siap Ditinjau",
    message:
      "Terdapat produk kritis di bawah Reorder Point yang menunggu persetujuan pengadaan di modul Smart Restock.",
    severity: "info",
    read: true,
    created_at: `${REFERENCE_DATE} 09:45`,
  });

  return notifs;
}

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: "ACT-1",
    action: "Sinkronisasi Dataset Simulasi",
    detail: "42 SKU, 30 hari histori penjualan, dan 17 batch kedaluwarsa dimuat.",
    timestamp: `${REFERENCE_DATE} 08:00`,
    type: "system",
  },
  {
    id: "ACT-2",
    action: "Deteksi Stok Habis",
    detail: "Pop Mie Ayam Bawang Cup 75g & Good Day Cappuccino 250ml mencapai 0 unit.",
    timestamp: `${REFERENCE_DATE} 08:15`,
    type: "stock_out",
  },
  {
    id: "ACT-3",
    action: "Peringatan Batch FEFO",
    detail: "Batch SR-2612-A (Sari Roti Tawar) melewati tanggal kedaluwarsa.",
    timestamp: `${REFERENCE_DATE} 09:05`,
    type: "fefo_action",
  },
];
