import { describe, expect, it } from "vitest";
import {
  calculateWeightedAverageCost,
  computeNextBalance,
  isLowStock,
} from "@/modules/inventory/inventory.math";
import {
  createTransferSchema,
  stockMovementActionSchema,
} from "@/modules/inventory/validators";

describe("Inventory Math & Validators", () => {
  it("enforces strict non-negative stock policy when allowNegativeStock is false", () => {
    const ok = computeNextBalance(10, -4, false);
    expect(ok).toEqual({ ok: true, nextQty: 6 });

    const denied = computeNextBalance(3, -5, false);
    expect(denied.ok).toBe(false);

    const allowedNeg = computeNextBalance(3, -5, true);
    expect(allowedNeg).toEqual({ ok: true, nextQty: -2 });
  });

  it("calculates weighted average cost accurately on incoming stock", () => {
    // 10 units @ 10,000 + 10 units @ 20,000 => 20 units @ 15,000
    const avg = calculateWeightedAverageCost(10, 10000, 10, 20000);
    expect(avg).toBe(15000);

    // No unitCost provided keeps existing averageCost
    const unchanged = calculateWeightedAverageCost(10, 15000, 5, undefined);
    expect(unchanged).toBe(15000);
  });

  it("flags low stock only when minStock > 0 and quantity <= minStock", () => {
    expect(isLowStock(5, 5)).toBe(true);
    expect(isLowStock(3, 5)).toBe(true);
    expect(isLowStock(6, 5)).toBe(false);
    expect(isLowStock(0, 0)).toBe(false);
  });

  it("rejects zero/negative quantities and missing reasons on adjustments/issues", () => {
    expect(() =>
      stockMovementActionSchema.parse({
        action: "RECEIVING",
        locationId: "loc_1",
        productId: "prod_1",
        quantity: 0,
      })
    ).toThrow();

    expect(() =>
      stockMovementActionSchema.parse({
        action: "ADJUSTMENT",
        locationId: "loc_1",
        productId: "prod_1",
        direction: "OUT",
        quantity: 2,
        reason: "",
      })
    ).toThrow();
  });

  it("rejects transfers where origin and destination locations are identical", () => {
    expect(() =>
      createTransferSchema.parse({
        fromLocationId: "loc_1",
        toLocationId: "loc_1",
        items: [{ productId: "prod_1", quantity: 5 }],
      })
    ).toThrow(/harus berbeda/);
  });
});
