import { z } from "zod";

const ZONE_CODE_REGEX = /^[A-Z0-9_]+$/;

export const createShippingZoneSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      ZONE_CODE_REGEX,
      "Code must use uppercase letters, numbers, or underscores"
    )
    .max(40),
  name: z.string().trim().min(2, "Name is required").max(80),
  feePaisa: z.coerce
    .number()
    .int()
    .min(0, "Shipping fee cannot be negative"),
  freeOverPaisa: z.coerce
    .number()
    .int()
    .positive("Threshold must be greater than zero")
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  estimatedDays: z.string().trim().min(2, "Estimated days is required").max(60),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const updateShippingZoneSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  feePaisa: z.coerce.number().int().min(0).optional(),
  freeOverPaisa: z.coerce
    .number()
    .int()
    .positive()
    .nullable()
    .optional(),
  estimatedDays: z.string().trim().min(2).max(60).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

export type CreateShippingZoneInput = z.infer<typeof createShippingZoneSchema>;
export type UpdateShippingZoneInput = z.infer<typeof updateShippingZoneSchema>;
