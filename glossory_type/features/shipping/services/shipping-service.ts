import { asc, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, shippingZones } from "@/db/schema";
import { ConflictError, NotFoundError } from "@/lib/api-error";
import type {
  CreateShippingZoneInput,
  UpdateShippingZoneInput,
} from "../types/schemas";

export interface ShippingZoneRecord {
  id: string;
  code: string;
  name: string;
  feePaisa: number;
  freeOverPaisa: number | null;
  estimatedDays: string;
  isActive: boolean;
  sortOrder: number;
}

export async function listShippingZones(options?: {
  activeOnly?: boolean;
}): Promise<ShippingZoneRecord[]> {
  const db = getDb();
  return db
    .select({
      id: shippingZones.id,
      code: shippingZones.code,
      name: shippingZones.name,
      feePaisa: shippingZones.feePaisa,
      freeOverPaisa: shippingZones.freeOverPaisa,
      estimatedDays: shippingZones.estimatedDays,
      isActive: shippingZones.isActive,
      sortOrder: shippingZones.sortOrder,
    })
    .from(shippingZones)
    .where(options?.activeOnly ? eq(shippingZones.isActive, true) : undefined)
    .orderBy(asc(shippingZones.sortOrder), asc(shippingZones.name));
}

export async function createShippingZone(
  input: CreateShippingZoneInput
): Promise<ShippingZoneRecord> {
  const db = getDb();
  const [created] = await db
    .insert(shippingZones)
    .values({
      code: input.code,
      name: input.name,
      feePaisa: input.feePaisa,
      freeOverPaisa: input.freeOverPaisa,
      estimatedDays: input.estimatedDays,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning();

  return created;
}

export async function updateShippingZone(
  id: string,
  input: UpdateShippingZoneInput
): Promise<ShippingZoneRecord> {
  const db = getDb();
  const existing = await db
    .select({ id: shippingZones.id })
    .from(shippingZones)
    .where(eq(shippingZones.id, id))
    .limit(1);

  if (!existing[0]) {
    throw new NotFoundError("Shipping zone not found");
  }

  const updateData: Partial<typeof shippingZones.$inferInsert> = {};
  if (input.name !== undefined) updateData.name = input.name;
  if (input.feePaisa !== undefined) updateData.feePaisa = input.feePaisa;
  if (input.freeOverPaisa !== undefined)
    updateData.freeOverPaisa = input.freeOverPaisa;
  if (input.estimatedDays !== undefined)
    updateData.estimatedDays = input.estimatedDays;
  if (input.isActive !== undefined) updateData.isActive = input.isActive;
  if (input.sortOrder !== undefined) updateData.sortOrder = input.sortOrder;

  const [updated] = await db
    .update(shippingZones)
    .set(updateData)
    .where(eq(shippingZones.id, id))
    .returning();

  return updated;
}

export async function deleteShippingZone(id: string): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: shippingZones.id })
    .from(shippingZones)
    .where(eq(shippingZones.id, id))
    .limit(1);

  if (!existing[0]) {
    throw new NotFoundError("Shipping zone not found");
  }

  const [orderCountRow] = await db
    .select({ total: count() })
    .from(orders)
    .where(eq(orders.shippingZoneId, id));

  if (Number(orderCountRow?.total ?? 0) > 0) {
    throw new ConflictError(
      "Cannot delete a shipping zone referenced by existing orders; disable it instead"
    );
  }

  await db.delete(shippingZones).where(eq(shippingZones.id, id));
}
