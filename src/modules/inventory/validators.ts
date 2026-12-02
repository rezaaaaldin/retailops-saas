import { z } from "zod";

const positiveQty = z.coerce
  .number()
  .finite("Kuantitas harus berupa angka yang valid.")
  .positive("Kuantitas harus lebih besar dari nol.");

export const listStockQuerySchema = z.object({
  locationId: z.string().trim().optional(),
  search: z.string().trim().optional(),
  lowStockOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateMinStockSchema = z.object({
  locationId: z.string().min(1, "Lokasi wajib dipilih."),
  productId: z.string().min(1, "Produk wajib dipilih."),
  minStock: z.coerce
    .number()
    .finite()
    .min(0, "Minimum stok tidak boleh negatif."),
});

export const stockMovementActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("RECEIVING"),
    locationId: z.string().min(1, "Lokasi wajib dipilih."),
    productId: z.string().min(1, "Produk wajib dipilih."),
    supplierId: z.string().trim().optional().or(z.literal("")),
    quantity: positiveQty,
    unitCost: z.coerce.number().finite().min(0).optional(),
    reason: z.string().trim().max(300).optional().or(z.literal("")),
  }),
  z.object({
    action: z.literal("ISSUE"),
    locationId: z.string().min(1, "Lokasi wajib dipilih."),
    productId: z.string().min(1, "Produk wajib dipilih."),
    quantity: positiveQty,
    reason: z
      .string()
      .trim()
      .min(3, "Alasan pengeluaran stok wajib diisi (minimal 3 karakter).")
      .max(300),
  }),
  z.object({
    action: z.literal("ADJUSTMENT"),
    locationId: z.string().min(1, "Lokasi wajib dipilih."),
    productId: z.string().min(1, "Produk wajib dipilih."),
    direction: z.enum(["IN", "OUT"]),
    quantity: positiveQty,
    reason: z
      .string()
      .trim()
      .min(3, "Alasan penyesuaian stok wajib diisi (minimal 3 karakter).")
      .max(300),
  }),
]);

export const listMovementsQuerySchema = z.object({
  locationId: z.string().trim().optional(),
  productId: z.string().trim().optional(),
  type: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const createTransferSchema = z
  .object({
    fromLocationId: z.string().min(1, "Lokasi asal wajib dipilih."),
    toLocationId: z.string().min(1, "Lokasi tujuan wajib dipilih."),
    notes: z.string().trim().max(300).optional().or(z.literal("")),
    items: z
      .array(
        z.object({
          productId: z.string().min(1, "Produk wajib dipilih."),
          quantity: positiveQty,
        })
      )
      .min(1, "Minimal 1 produk untuk ditransfer."),
  })
  .refine((data) => data.fromLocationId !== data.toLocationId, {
    message: "Lokasi asal dan lokasi tujuan harus berbeda.",
    path: ["toLocationId"],
  });

export const transferTransitionSchema = z.object({
  action: z.enum(["SEND", "RECEIVE", "CANCEL"]),
});
