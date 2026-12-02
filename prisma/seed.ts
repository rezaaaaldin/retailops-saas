import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/core/auth/password.ts";
import {
  buildAllDemoDatasets,
  type DemoTenantDataset,
} from "../src/modules/demo/demo.generator.ts";

function getRoleDefaults(role: "OWNER" | "ADMIN" | "STAFF") {
  if (role === "STAFF") {
    return {
      canManageCatalog: false,
      canManageInventory: false,
      canCreateSale: true,
      canVoidSale: false,
      canViewReports: false,
    };
  }
  return {
    canManageCatalog: true,
    canManageInventory: true,
    canCreateSale: true,
    canVoidSale: true,
    canViewReports: true,
  };
}

const prisma = new PrismaClient();

async function seedDemoTenant(
  dataset: DemoTenantDataset,
  accounts: {
    ownerEmail: string;
    ownerName: string;
    adminEmail: string;
    adminName: string;
    staffAccounts: { email: string; name: string; locationCode: string }[];
  },
  supplierName: string
) {
  // Remove previous demo tenant cleanly (does not touch real tenants)
  await prisma.tenant.deleteMany({
    where: { slug: dataset.slug, isDemo: true },
  });

  const passwordHash = await hashPassword("DemoRetailOps123!");

  const tenant = await prisma.tenant.create({
    data: {
      name: dataset.name,
      slug: dataset.slug,
      timezone: "Asia/Jakarta",
      currency: "IDR",
      isDemo: true,
    },
  });

  // Locations & 1:1 Default Warehouses
  const locationMap = new Map<string, { id: string; warehouseId: string }>();
  for (const loc of dataset.locations) {
    const createdLoc = await prisma.location.create({
      data: {
        tenantId: tenant.id,
        code: loc.code,
        name: loc.name,
        isPrimary: loc.isPrimary,
      },
    });
    const wh = await prisma.warehouse.create({
      data: {
        tenantId: tenant.id,
        locationId: createdLoc.id,
        name: `Gudang ${loc.name}`,
        isDefault: true,
      },
    });
    locationMap.set(loc.code, { id: createdLoc.id, warehouseId: wh.id });
  }

  // Demo Users & Memberships
  const upsertUser = async (email: string, name: string) =>
    prisma.user.upsert({
      where: { email },
      update: { name, passwordHash, isActive: true },
      create: { email, name, passwordHash, isActive: true },
    });

  const ownerUser = await upsertUser(accounts.ownerEmail, accounts.ownerName);
  await prisma.tenantMembership.create({
    data: {
      tenantId: tenant.id,
      userId: ownerUser.id,
      role: "OWNER",
      isPrimaryOwner: true,
      locationScopeMode: "ALL",
      ...getRoleDefaults("OWNER"),
    },
  });

  const adminUser = await upsertUser(accounts.adminEmail, accounts.adminName);
  await prisma.tenantMembership.create({
    data: {
      tenantId: tenant.id,
      userId: adminUser.id,
      role: "ADMIN",
      locationScopeMode: "ALL",
      ...getRoleDefaults("ADMIN"),
    },
  });

  for (const st of accounts.staffAccounts) {
    const staffUser = await upsertUser(st.email, st.name);
    const loc = locationMap.get(st.locationCode)!;
    await prisma.tenantMembership.create({
      data: {
        tenantId: tenant.id,
        userId: staffUser.id,
        role: "STAFF",
        locationScopeMode: "RESTRICTED",
        ...getRoleDefaults("STAFF"),
        locationAccess: {
          create: { locationId: loc.id },
        },
      },
    });
  }

  // Categories & Products
  const categoryNames = Array.from(
    new Set(dataset.products.map((p) => p.category))
  );
  const categoryMap = new Map<string, string>();
  for (const catName of categoryNames) {
    const cat = await prisma.category.create({
      data: { tenantId: tenant.id, name: catName },
    });
    categoryMap.set(catName, cat.id);
  }

  const productMap = new Map<string, { id: string; spec: (typeof dataset.products)[0] }>();
  for (const p of dataset.products) {
    const created = await prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: categoryMap.get(p.category),
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        sellingPrice: p.sellingPrice,
      },
    });
    productMap.set(p.sku, { id: created.id, spec: p });
  }

  const supplier = await prisma.supplier.create({
    data: {
      tenantId: tenant.id,
      name: supplierName,
      contactName: "Bagian Distribusi",
      phone: "021-5550199",
    },
  });

  // Final Stock Balances
  for (const [key, qty] of Object.entries(dataset.finalBalances)) {
    const [locCode, sku] = key.split("::");
    const loc = locationMap.get(locCode)!;
    const prod = productMap.get(sku)!;
    await prisma.stockBalance.create({
      data: {
        tenantId: tenant.id,
        locationId: loc.id,
        warehouseId: loc.warehouseId,
        productId: prod.id,
        quantity: qty,
        minStock: prod.spec.minStock,
        averageCost: prod.spec.unitCost,
      },
    });
  }

  // Stock Movement Ledger
  await prisma.stockMovement.createMany({
    data: dataset.movements.map((m) => {
      const loc = locationMap.get(m.locationCode)!;
      const prod = productMap.get(m.sku)!;
      return {
        tenantId: tenant.id,
        locationId: loc.id,
        warehouseId: loc.warehouseId,
        productId: prod.id,
        supplierId: m.type === "RECEIVING" ? supplier.id : null,
        actorId: ownerUser.id,
        type: m.type,
        quantityDelta: m.quantityDelta,
        balanceAfter: m.balanceAfter,
        unitCost: m.unitCost ?? null,
        reason: m.reason,
        createdAt: m.createdAt,
      };
    }),
  });

  // Transfers (Urban Living only)
  for (const trf of dataset.transfers) {
    const fromLoc = locationMap.get(trf.fromLocationCode)!;
    const toLoc = locationMap.get(trf.toLocationCode)!;
    await prisma.stockTransfer.create({
      data: {
        tenantId: tenant.id,
        transferNumber: trf.transferNumber,
        fromLocationId: fromLoc.id,
        toLocationId: toLoc.id,
        status: trf.status,
        createdById: adminUser.id,
        sentAt: trf.createdAt,
        receivedAt: trf.createdAt,
        createdAt: trf.createdAt,
        items: {
          create: trf.items.map((i) => ({
            productId: productMap.get(i.sku)!.id,
            quantity: i.quantity,
          })),
        },
      },
    });
  }

  // Sales Transactions & Items
  for (const sale of dataset.sales) {
    const loc = locationMap.get(sale.locationCode)!;
    await prisma.salesTransaction.create({
      data: {
        tenantId: tenant.id,
        locationId: loc.id,
        cashierId: adminUser.id,
        transactionNumber: sale.transactionNumber,
        status: sale.status,
        paymentStatus: "PAID",
        paymentMethod: sale.paymentMethod,
        subtotalAmount: sale.totalAmount,
        totalAmount: sale.totalAmount,
        voidReason: sale.voidReason ?? null,
        voidedById: sale.status === "VOIDED" ? ownerUser.id : null,
        voidedAt: sale.status === "VOIDED" ? sale.createdAt : null,
        createdAt: sale.createdAt,
        items: {
          create: sale.items.map((item) => ({
            productId: productMap.get(item.sku)!.id,
            skuSnapshot: item.sku,
            productNameSnapshot: item.name,
            unitSnapshot: item.unit,
            unitPriceSnapshot: item.unitPrice,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
          })),
        },
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      tenantId: tenant.id,
      actorId: ownerUser.id,
      action: "DEMO_SEED_COMPLETED",
      entityType: "Tenant",
      entityId: tenant.id,
      summary: `Data demo 12 bulan untuk '${dataset.name}' berhasil di-seed.`,
    },
  });
}

async function main() {
  const { nusantaraMart, urbanLiving } = buildAllDemoDatasets();

  await seedDemoTenant(
    nusantaraMart,
    {
      ownerEmail: "owner@nusantara-demo.id",
      ownerName: "Andi Pratama (Owner Demo)",
      adminEmail: "admin@nusantara-demo.id",
      adminName: "Rina Wijaya (Admin Demo)",
      staffAccounts: [
        {
          email: "staff@nusantara-demo.id",
          name: "Dedi Kurniawan (Staff Demo)",
          locationCode: "MAIN",
        },
      ],
    },
    "PT Distribusi Sembako Nusantara"
  );

  await seedDemoTenant(
    urbanLiving,
    {
      ownerEmail: "owner@urbanliving-demo.id",
      ownerName: "Sari Kusuma (Owner Demo)",
      adminEmail: "admin@urbanliving-demo.id",
      adminName: "Bima Nugroho (Admin Demo)",
      staffAccounts: [
        {
          email: "staff.jkt@urbanliving-demo.id",
          name: "Tari Putri (Staff JKT Demo)",
          locationCode: "JKT-01",
        },
        {
          email: "staff.bdg@urbanliving-demo.id",
          name: "Reza Mahendra (Staff BDG Demo)",
          locationCode: "BDG-01",
        },
      ],
    },
    "CV Karya Interior Indonesia"
  );

  console.log("Demo tenants seeded successfully: Nusantara Mart & Urban Living Store.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
