import { z } from "zod";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/format";

const bdPhoneField = z
  .string()
  .trim()
  .transform((v) => normalizeBdPhone(v))
  .refine(
    (v) => isValidBdPhone(v),
    "Enter a valid 11-digit Bangladesh mobile number (01[3-9]XXXXXXXX)"
  );

export const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Full name is required")
    .max(100, "Name is too long"),
  customerPhone: bdPhoneField,
  customerEmail: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toLowerCase() : null))
    .refine(
      (v) => v === null || z.email().safeParse(v).success,
      "Invalid email address"
    ),
  shippingZoneId: z.string().uuid("Select a valid delivery zone"),
  division: z.string().trim().min(2, "Division is required").max(60),
  district: z.string().trim().min(2, "District is required").max(60),
  area: z.string().trim().min(2, "Area / Thana is required").max(80),
  streetAddress: z
    .string()
    .trim()
    .min(5, "House, road, and street address are required")
    .max(250),
  paymentMethod: z.enum(["COD", "SSLCOMMERZ"]),
  notes: z
    .string()
    .trim()
    .max(400)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  saveAddress: z.boolean().default(false),
});

export const trackOrderSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Enter a valid order number")
    .max(40),
  phone: bdPhoneField,
});

export const adminTransitionOrderSchema = z.object({
  toStatus: z.enum([
    "PENDING_PAYMENT",
    "PENDING_CONFIRMATION",
    "CONFIRMED",
    "PACKED",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "RETURNED",
  ]),
  note: z
    .string()
    .trim()
    .max(400)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  courierName: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  trackingCode: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const customerAddressSchema = z.object({
  label: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  recipientName: z.string().trim().min(2, "Recipient name is required").max(100),
  phone: bdPhoneField,
  division: z.string().trim().min(2, "Division is required").max(60),
  district: z.string().trim().min(2, "District is required").max(60),
  area: z.string().trim().min(2, "Area is required").max(80),
  streetAddress: z.string().trim().min(5, "Street address is required").max(250),
  isDefault: z.boolean().default(false),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type TrackOrderInput = z.infer<typeof trackOrderSchema>;
export type AdminTransitionOrderInput = z.infer<
  typeof adminTransitionOrderSchema
>;
export type CustomerAddressInput = z.infer<typeof customerAddressSchema>;
