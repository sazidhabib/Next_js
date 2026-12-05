import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { blockedPhones } from "@/db/schema";
import { NotFoundError } from "@/lib/api-error";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/format";

export const blockPhoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform((v) => normalizeBdPhone(v))
    .refine(
      (v) => isValidBdPhone(v),
      "Enter a valid 11-digit Bangladesh mobile number (01[3-9]XXXXXXXX)"
    ),
  reason: z
    .string()
    .trim()
    .max(200, "Reason must be at most 200 characters")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type BlockPhoneInput = z.infer<typeof blockPhoneSchema>;

export interface BlockedPhoneRecord {
  phone: string;
  reason: string | null;
  createdAt: string;
}

export async function listBlockedPhones(): Promise<BlockedPhoneRecord[]> {
  const db = getDb();
  const rows = await db
    .select({
      phone: blockedPhones.phone,
      reason: blockedPhones.reason,
      createdAt: blockedPhones.createdAt,
    })
    .from(blockedPhones)
    .orderBy(desc(blockedPhones.createdAt));

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function blockPhone(
  input: BlockPhoneInput
): Promise<BlockedPhoneRecord> {
  const db = getDb();
  const [row] = await db
    .insert(blockedPhones)
    .values({
      phone: input.phone,
      reason: input.reason,
    })
    .onConflictDoUpdate({
      target: blockedPhones.phone,
      set: {
        reason: input.reason,
      },
    })
    .returning();

  return {
    phone: row.phone,
    reason: row.reason,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function unblockPhone(rawPhone: string): Promise<void> {
  const normalized = normalizeBdPhone(rawPhone);
  const db = getDb();

  const deleted = await db
    .delete(blockedPhones)
    .where(eq(blockedPhones.phone, normalized))
    .returning({ phone: blockedPhones.phone });

  if (!deleted[0]) {
    throw new NotFoundError("Blocked phone record not found");
  }
}
