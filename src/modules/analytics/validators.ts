import { z } from "zod";

export const analyticsFilterSchema = z.object({
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  locationId: z.string().trim().optional(),
  granularity: z.enum(["day", "week", "month"]).default("day"),
});

export const exportQuerySchema = analyticsFilterSchema.extend({
  type: z.enum(["sales", "inventory"]).default("sales"),
});
