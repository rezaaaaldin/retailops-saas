import { z } from "zod";

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(80, "Nama kategori maksimal 80 karakter."),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, "SKU minimal 2 karakter.")
    .max(50, "SKU maksimal 50 karakter.")
    .regex(
      /^[A-Za-z0-9._-]+$/,
      "SKU hanya boleh berisi huruf, angka, '.', '-', atau '_'."
    )
    .toUpperCase(),
  name: z
    .string()
    .trim()
    .min(2, "Nama produk minimal 2 karakter.")
    .max(150, "Nama produk maksimal 150 karakter."),
  categoryId: z.string().trim().optional().or(z.literal("")),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi.")
    .max(30, "Satuan maksimal 30 karakter.")
    .default("pcs"),
  sellingPrice: z.coerce
    .number()
    .finite("Harga jual harus berupa angka yang valid.")
    .min(0, "Harga jual tidak boleh negatif."),
});

export const updateProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[A-Za-z0-9._-]+$/)
    .toUpperCase()
    .optional(),
  name: z.string().trim().min(2).max(150).optional(),
  categoryId: z.string().trim().nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  unit: z.string().trim().min(1).max(30).optional(),
  sellingPrice: z.coerce.number().finite().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const listProductsQuerySchema = z.object({
  search: z.string().trim().optional(),
  categoryId: z.string().trim().optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const createSupplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama supplier minimal 2 karakter.")
    .max(120, "Nama supplier maksimal 120 karakter."),
  contactName: z.string().trim().max(100).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .toLowerCase()
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const updateSupplierSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  contactName: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .toLowerCase()
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(300).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const listSuppliersQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
