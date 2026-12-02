import { z } from "zod";

export const registerWorkspaceSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Nama perusahaan minimal 2 karakter.")
    .max(100, "Nama perusahaan maksimal 100 karakter."),
  ownerName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(128, "Password maksimal 128 karakter."),
  timezone: z.string().trim().min(1).default("Asia/Jakarta"),
  currency: z
    .string()
    .trim()
    .length(3, "Kode mata uang harus 3 huruf (mis. IDR, USD).")
    .toUpperCase()
    .default("IDR"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
  password: z.string().min(1, "Password wajib diisi."),
});

export const switchWorkspaceSchema = z.object({
  tenantId: z.string().min(1, "ID workspace wajib diisi."),
});

export const updateCompanyProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama perusahaan minimal 2 karakter.")
    .max(100, "Nama perusahaan maksimal 100 karakter."),
  logoUrl: z
    .string()
    .trim()
    .url("URL logo tidak valid.")
    .optional()
    .or(z.literal("")),
  timezone: z.string().trim().min(1, "Zona waktu wajib diisi."),
  currency: z
    .string()
    .trim()
    .length(3, "Kode mata uang harus 3 huruf.")
    .toUpperCase(),
});

export const createLocationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lokasi minimal 2 karakter.")
    .max(100, "Nama lokasi maksimal 100 karakter."),
  code: z
    .string()
    .trim()
    .min(2, "Kode lokasi minimal 2 karakter.")
    .max(20, "Kode lokasi maksimal 20 karakter.")
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Kode lokasi hanya boleh berisi huruf, angka, '-' atau '_'."
    )
    .toUpperCase(),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const updateLocationSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const permissionsInputSchema = z.object({
  canManageCatalog: z.boolean().optional(),
  canManageInventory: z.boolean().optional(),
  canCreateSale: z.boolean().optional(),
  canVoidSale: z.boolean().optional(),
  canViewReports: z.boolean().optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(128)
    .optional(),
  role: z.enum(["OWNER", "ADMIN", "STAFF"]),
  locationScopeMode: z.enum(["ALL", "RESTRICTED"]).default("RESTRICTED"),
  allowedLocationIds: z.array(z.string()).default([]),
  permissions: permissionsInputSchema.optional(),
});

export const updateMemberSchema = z.object({
  role: z.enum(["OWNER", "ADMIN", "STAFF"]).optional(),
  status: z.enum(["ACTIVE", "DISABLED"]).optional(),
  locationScopeMode: z.enum(["ALL", "RESTRICTED"]).optional(),
  allowedLocationIds: z.array(z.string()).optional(),
  permissions: permissionsInputSchema.optional(),
});
