import { describe, expect, it } from "vitest";
import {
  createCategorySchema,
  createProductSchema,
  createSupplierSchema,
  listProductsQuerySchema,
} from "@/modules/catalog/validators";

describe("Catalog Validators", () => {
  it("normalizes SKU to uppercase and validates sellingPrice >= 0", () => {
    const parsed = createProductSchema.parse({
      sku: "prd-001",
      name: "Beras Premium 5kg",
      unit: "karung",
      sellingPrice: 75000,
    });

    expect(parsed.sku).toBe("PRD-001");
    expect(parsed.sellingPrice).toBe(75000);

    expect(() =>
      createProductSchema.parse({
        sku: "PRD 001!",
        name: "Invalid SKU",
        sellingPrice: 1000,
      })
    ).toThrow();

    expect(() =>
      createProductSchema.parse({
        sku: "PRD-002",
        name: "Negative Price",
        sellingPrice: -500,
      })
    ).toThrow();
  });

  it("validates category and supplier inputs", () => {
    const cat = createCategorySchema.parse({ name: "Sembako" });
    expect(cat.name).toBe("Sembako");

    const sup = createSupplierSchema.parse({
      name: "PT Sumber Makmur",
      email: "Sales@Makmur.id",
    });
    expect(sup.email).toBe("sales@makmur.id");
  });

  it("applies default pagination bounds for product listing", () => {
    const query = listProductsQuerySchema.parse({});
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
    expect(query.status).toBe("all");
  });
});
