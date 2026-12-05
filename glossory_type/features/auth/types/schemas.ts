import { z } from "zod";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/format";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email address")),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? normalizeBdPhone(value) : undefined))
    .refine(
      (value) => value === undefined || isValidBdPhone(value),
      "Invalid Bangladesh phone number (expected 01[3-9]XXXXXXXX)"
    ),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email or phone number is required")
    .max(255, "Identifier is too long"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password must be at most 128 characters"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export interface SessionUser {
  id: string;
  email: string | null;
  phone: string | null;
  name: string;
  role: "CUSTOMER" | "ADMIN";
}
