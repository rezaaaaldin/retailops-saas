export interface DemoProductSpec {
  sku: string;
  name: string;
  category: string;
  unit: string;
  sellingPrice: number;
  unitCost: number;
  minStock: number;
  initialStock: number;
}

export interface DemoMovementRecord {
  locationCode: string;
  sku: string;
  type:
    | "RECEIVING"
    | "ADJUSTMENT_OUT"
    | "TRANSFER_OUT"
    | "TRANSFER_IN"
    | "SALE"
    | "VOID_REVERSAL";
  quantityDelta: number;
  balanceAfter: number;
  unitCost?: number;
  reason: string;
  createdAt: Date;
}

export interface DemoSaleRecord {
  locationCode: string;
  transactionNumber: string;
  status: "COMPLETED" | "VOIDED";
  paymentMethod: "CASH" | "CARD" | "TRANSFER" | "EWALLET";
  createdAt: Date;
  voidReason?: string;
  items: {
    sku: string;
    name: string;
    unit: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  totalAmount: number;
}

export interface DemoTransferRecord {
  transferNumber: string;
  fromLocationCode: string;
  toLocationCode: string;
  status: "RECEIVED" | "IN_TRANSIT";
  createdAt: Date;
  items: { sku: string; quantity: number }[];
}

export interface DemoTenantDataset {
  slug: string;
  name: string;
  isMultiBranch: boolean;
  locations: { code: string; name: string; isPrimary: boolean }[];
  products: DemoProductSpec[];
  movements: DemoMovementRecord[];
  sales: DemoSaleRecord[];
  transfers: DemoTransferRecord[];
  finalBalances: Record<string, number>; // key: `${locationCode}::${sku}`
}

// Deterministic PRNG (Mulberry32) so seeded demo data is repeatable
function createRng(seed: number) {
  let a = seed;
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateTenantDataset(params: {
  slug: string;
  name: string;
  seed: number;
  locations: { code: string; name: string; isPrimary: boolean }[];
  products: DemoProductSpec[];
  referenceDate: Date;
}): DemoTenantDataset {
  const rng = createRng(params.seed);
  const balances: Record<string, number> = {};
  const movements: DemoMovementRecord[] = [];
  const sales: DemoSaleRecord[] = [];
  const transfers: DemoTransferRecord[] = [];

  const getKey = (loc: string, sku: string) => `${loc}::${sku}`;

  const recordMovement = (
    locationCode: string,
    sku: string,
    type: DemoMovementRecord["type"],
    delta: number,
    reason: string,
    createdAt: Date,
    unitCost?: number
  ) => {
    const key = getKey(locationCode, sku);
    const current = balances[key] ?? 0;
    const next = Number((current + delta).toFixed(3));
    if (next < 0) {
      throw new Error(`Demo generator negative stock for ${key}: ${next}`);
    }
    balances[key] = next;
    movements.push({
      locationCode,
      sku,
      type,
      quantityDelta: delta,
      balanceAfter: next,
      unitCost,
      reason,
      createdAt,
    });
  };

  // Start 12 months ago
  const startDate = new Date(params.referenceDate);
  startDate.setUTCMonth(startDate.getUTCMonth() - 12);
  startDate.setUTCHours(9, 0, 0, 0);

  // Initial stock receiving per location
  for (const loc of params.locations) {
    for (const prod of params.products) {
      recordMovement(
        loc.code,
        prod.sku,
        "RECEIVING",
        prod.initialStock,
        "Stok awal pembukaan periode",
        new Date(startDate),
        prod.unitCost
      );
    }
  }

  let saleCounter = 1;
  let transferCounter = 1;
  const paymentMethods: DemoSaleRecord["paymentMethod"][] = [
    "CASH",
    "EWALLET",
    "CARD",
    "TRANSFER",
  ];

  // Simulate 12 months (~360 days, sampling operational days)
  for (let dayOffset = 1; dayOffset <= 360; dayOffset += 3) {
    const currentDay = new Date(startDate.getTime() + dayOffset * 86400000);
    // Seasonal multiplier (higher around month 6 and month 11-12)
    const monthIndex = Math.floor(dayOffset / 30);
    const seasonalBoost = monthIndex === 5 || monthIndex >= 10 ? 1.3 : 1.0;

    // Periodic restock every ~30 days
    if (dayOffset % 30 === 1) {
      for (const loc of params.locations) {
        for (const prod of params.products) {
          const key = getKey(loc.code, prod.sku);
          const current = balances[key] ?? 0;
          if (current <= prod.minStock * 2) {
            const restockQty = Math.round(prod.initialStock * 0.8);
            recordMovement(
              loc.code,
              prod.sku,
              "RECEIVING",
              restockQty,
              `Restock bulanan ke-${monthIndex + 1}`,
              new Date(currentDay.getTime() - 3600000),
              prod.unitCost
            );
          }
        }
      }
    }

    // Periodic stock transfer for multi-branch every ~60 days
    if (params.locations.length > 1 && dayOffset % 60 === 16) {
      const fromLoc = params.locations[0].code;
      const toLoc = params.locations[1].code;
      const prod = params.products[transferCounter % params.products.length];
      const available = balances[getKey(fromLoc, prod.sku)] ?? 0;
      const transferQty = Math.min(5, Math.floor(available / 2));

      if (transferQty >= 2) {
        const trfNum = `TRF-DEMO-${String(transferCounter++).padStart(3, "0")}`;
        recordMovement(
          fromLoc,
          prod.sku,
          "TRANSFER_OUT",
          -transferQty,
          `Transfer keluar ${trfNum}`,
          currentDay
        );
        recordMovement(
          toLoc,
          prod.sku,
          "TRANSFER_IN",
          transferQty,
          `Transfer masuk ${trfNum}`,
          new Date(currentDay.getTime() + 7200000)
        );
        transfers.push({
          transferNumber: trfNum,
          fromLocationCode: fromLoc,
          toLocationCode: toLoc,
          status: "RECEIVED",
          createdAt: currentDay,
          items: [{ sku: prod.sku, quantity: transferQty }],
        });
      }
    }

    // Generate 1-2 sales per location per sampled day
    for (const loc of params.locations) {
      const txCount = rng() * seasonalBoost > 0.65 ? 2 : 1;
      for (let t = 0; t < txCount; t++) {
        const itemCount = rng() > 0.5 ? 2 : 1;
        const chosenProducts = new Set<DemoProductSpec>();
        for (let i = 0; i < itemCount; i++) {
          const idx = Math.floor(rng() * params.products.length);
          chosenProducts.add(params.products[idx]);
        }

        const saleItems: DemoSaleRecord["items"] = [];
        for (const prod of chosenProducts) {
          const available = balances[getKey(loc.code, prod.sku)] ?? 0;
          const reqQty = Math.min(available, Math.floor(rng() * 3) + 1);
          if (reqQty > 0) {
            saleItems.push({
              sku: prod.sku,
              name: prod.name,
              unit: prod.unit,
              unitPrice: prod.sellingPrice,
              quantity: reqQty,
              lineTotal: Number((prod.sellingPrice * reqQty).toFixed(2)),
            });
          }
        }

        if (saleItems.length === 0) continue;

        const txTime = new Date(
          currentDay.getTime() + (t + 1) * 3600000 + Math.floor(rng() * 1800) * 1000
        );
        const txNum = `INV-DEMO-${String(saleCounter++).padStart(4, "0")}`;
        const totalAmount = Number(
          saleItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2)
        );

        for (const item of saleItems) {
          recordMovement(
            loc.code,
            item.sku,
            "SALE",
            -item.quantity,
            `Penjualan ${txNum}`,
            txTime
          );
        }

        // Occasionally void 1 out of ~35 transactions for realistic audit history
        const shouldVoid = saleCounter % 35 === 0;
        if (shouldVoid) {
          const voidTime = new Date(txTime.getTime() + 1800000);
          for (const item of saleItems) {
            recordMovement(
              loc.code,
              item.sku,
              "VOID_REVERSAL",
              item.quantity,
              `Void transaksi ${txNum}: Kesalahan input kasir`,
              voidTime
            );
          }
        }

        sales.push({
          locationCode: loc.code,
          transactionNumber: txNum,
          status: shouldVoid ? "VOIDED" : "COMPLETED",
          paymentMethod:
            paymentMethods[Math.floor(rng() * paymentMethods.length)],
          createdAt: txTime,
          voidReason: shouldVoid ? "Kesalahan input kasir" : undefined,
          items: saleItems,
          totalAmount,
        });
      }
    }
  }

  return {
    slug: params.slug,
    name: params.name,
    isMultiBranch: params.locations.length > 1,
    locations: params.locations,
    products: params.products,
    movements,
    sales,
    transfers,
    finalBalances: balances,
  };
}

export function buildAllDemoDatasets(referenceDate = new Date()) {
  const nusantaraMart = generateTenantDataset({
    slug: "demo-nusantara-mart",
    name: "Nusantara Mart",
    seed: 1001,
    referenceDate,
    locations: [{ code: "MAIN", name: "Toko Utama Nusantara", isPrimary: true }],
    products: [
      {
        sku: "NM-BRS-01",
        name: "Beras Premium 5kg",
        category: "Sembako",
        unit: "karung",
        sellingPrice: 74000,
        unitCost: 62000,
        minStock: 10,
        initialStock: 45,
      },
      {
        sku: "NM-MYK-02",
        name: "Minyak Goreng 2L",
        category: "Sembako",
        unit: "pouch",
        sellingPrice: 36000,
        unitCost: 30000,
        minStock: 12,
        initialStock: 50,
      },
      {
        sku: "NM-KOP-03",
        name: "Kopi Arabika Bubuk 250g",
        category: "Minuman",
        unit: "pack",
        sellingPrice: 48000,
        unitCost: 35000,
        minStock: 8,
        initialStock: 30,
      },
      {
        sku: "NM-GLP-04",
        name: "Gula Pasir Putih 1kg",
        category: "Sembako",
        unit: "pack",
        sellingPrice: 17500,
        unitCost: 14500,
        minStock: 15,
        initialStock: 60,
      },
      {
        sku: "NM-SBN-05",
        name: "Sabun Cuci Piring 750ml",
        category: "Kebutuhan Rumah",
        unit: "botol",
        sellingPrice: 19000,
        unitCost: 14000,
        minStock: 10,
        initialStock: 35,
      },
    ],
  });

  const urbanLiving = generateTenantDataset({
    slug: "demo-urban-living",
    name: "Urban Living Store",
    seed: 2002,
    referenceDate,
    locations: [
      { code: "JKT-01", name: "Cabang Jakarta Selatan", isPrimary: true },
      { code: "BDG-01", name: "Cabang Bandung", isPrimary: false },
    ],
    products: [
      {
        sku: "UL-LMP-01",
        name: "Lampu Meja Minimalis",
        category: "Pencahayaan",
        unit: "pcs",
        sellingPrice: 245000,
        unitCost: 165000,
        minStock: 5,
        initialStock: 25,
      },
      {
        sku: "UL-KRS-02",
        name: "Kursi Kerja Ergonomis",
        category: "Furnitur",
        unit: "unit",
        sellingPrice: 1250000,
        unitCost: 890000,
        minStock: 3,
        initialStock: 15,
      },
      {
        sku: "UL-RAK-03",
        name: "Rak Buku Kayu 4 Susun",
        category: "Furnitur",
        unit: "unit",
        sellingPrice: 540000,
        unitCost: 380000,
        minStock: 4,
        initialStock: 18,
      },
      {
        sku: "UL-KRP-04",
        name: "Karpet Ruang Tamu 160x230",
        category: "Tekstil Rumah",
        unit: "pcs",
        sellingPrice: 420000,
        unitCost: 280000,
        minStock: 4,
        initialStock: 20,
      },
      {
        sku: "UL-ORG-05",
        name: "Kotak Organizer Lipat",
        category: "Penyimpanan",
        unit: "pcs",
        sellingPrice: 85000,
        unitCost: 52000,
        minStock: 8,
        initialStock: 40,
      },
    ],
  });

  return { nusantaraMart, urbanLiving };
}
