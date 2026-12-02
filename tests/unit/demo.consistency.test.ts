import { describe, expect, it } from "vitest";
import { buildAllDemoDatasets } from "@/modules/demo/demo.generator";

describe("Demo Dataset Mathematical & Operational Consistency", () => {
  const { nusantaraMart, urbanLiving } = buildAllDemoDatasets(
    new Date("2026-11-22T12:00:00Z")
  );

  it("reconciles every final stock balance with the sum of stock movements", () => {
    for (const dataset of [nusantaraMart, urbanLiving]) {
      const ledgerSums: Record<string, number> = {};
      for (const mov of dataset.movements) {
        const key = `${mov.locationCode}::${mov.sku}`;
        ledgerSums[key] = Number(
          ((ledgerSums[key] ?? 0) + mov.quantityDelta).toFixed(3)
        );
        expect(mov.balanceAfter).toBeGreaterThanOrEqual(0);
      }

      expect(ledgerSums).toEqual(dataset.finalBalances);
    }
  });

  it("ensures every sale total equals the exact sum of its item lineTotals", () => {
    for (const dataset of [nusantaraMart, urbanLiving]) {
      expect(dataset.sales.length).toBeGreaterThan(50);
      for (const sale of dataset.sales) {
        const itemSum = Number(
          sale.items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2)
        );
        expect(sale.totalAmount).toBe(itemSum);
      }
    }
  });

  it("enforces single-location vs multi-branch demo scenarios", () => {
    expect(nusantaraMart.isMultiBranch).toBe(false);
    expect(nusantaraMart.locations).toHaveLength(1);
    expect(nusantaraMart.transfers).toHaveLength(0);

    expect(urbanLiving.isMultiBranch).toBe(true);
    expect(urbanLiving.locations).toHaveLength(2);
    expect(urbanLiving.transfers.length).toBeGreaterThan(0);

    const jktSales = urbanLiving.sales.filter(
      (s) => s.locationCode === "JKT-01" && s.status === "COMPLETED"
    );
    const bdgSales = urbanLiving.sales.filter(
      (s) => s.locationCode === "BDG-01" && s.status === "COMPLETED"
    );
    expect(jktSales.length).toBeGreaterThan(10);
    expect(bdgSales.length).toBeGreaterThan(10);
  });
});
