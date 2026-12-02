import { describe, expect, it } from "vitest";
import {
  calculateDiscountAmount,
  calculateSaleTotals,
} from "@/modules/sales/sales.math";
import { createSaleSchema, voidSaleSchema } from "@/modules/sales/validators";

describe("Sales Calculation & Validators", () => {
  it("computes item-level and order-level discounts accurately without going negative", () => {
    const result = calculateSaleTotals(
      [
        {
          productId: "p1",
          unitPrice: 50000,
          quantity: 2,
          discountType: "PERCENT",
          discountValue: 10, // 10% off 100,000 => 90,000
        },
        {
          productId: "p2",
          unitPrice: 20000,
          quantity: 1,
          discountType: "AMOUNT",
          discountValue: 5000, // 20,000 - 5,000 => 15,000
        },
      ],
      "AMOUNT",
      5000 // order discount 5,000 => 105,000 - 5,000 = 100,000
    );

    expect(result.subtotalAmount).toBe(105000);
    expect(result.discountAmount).toBe(5000);
    expect(result.totalAmount).toBe(100000);
  });

  it("caps fixed discount at baseAmount and rejects percent > 100", () => {
    expect(calculateDiscountAmount(10000, "AMOUNT", 50000)).toBe(10000);
    expect(() => calculateDiscountAmount(10000, "PERCENT", 120)).toThrow(
      /melebihi 100%/
    );
  });

  it("rejects empty items, non-positive quantity, and missing voidReason", () => {
    expect(() =>
      createSaleSchema.parse({
        locationId: "loc_1",
        items: [],
      })
    ).toThrow();

    expect(() =>
      createSaleSchema.parse({
        locationId: "loc_1",
        items: [{ productId: "p1", quantity: 0 }],
      })
    ).toThrow();

    expect(() => voidSaleSchema.parse({ voidReason: "" })).toThrow();
  });
});
