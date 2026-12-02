import { z } from "zod";

export const createSaleSchema = z.object({
  locationId: z.string().min(1, "Lokasi transaksi wajib dipilih."),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  paymentStatus: z.enum(["PAID", "UNPAID"]).default("PAID"),
  paymentMethod: z
    .enum(["CASH", "CARD", "TRANSFER", "EWALLET", "OTHER"])
    .default("CASH"),
  discountType: z.enum(["NONE", "AMOUNT", "PERCENT"]).default("NONE"),
  discountValue: z.coerce.number().finite().min(0).default(0),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Produk wajib dipilih."),
        quantity: z.coerce
          .number()
          .finite()
          .positive("Kuantitas item harus lebih dari nol."),
        discountType: z.enum(["NONE", "AMOUNT", "PERCENT"]).default("NONE"),
        discountValue: z.coerce.number().finite().min(0).default(0),
      })
    )
    .min(1, "Transaksi harus memiliki minimal 1 item produk."),
});

export const listSalesQuerySchema = z.object({
  locationId: z.string().trim().optional(),
  status: z.enum(["all", "COMPLETED", "VOIDED"]).default("all"),
  search: z.string().trim().optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const voidSaleSchema = z.object({
  voidReason: z
    .string()
    .trim()
    .min(3, "Alasan pembatalan transaksi wajib diisi (minimal 3 karakter).")
    .max(300),
});
