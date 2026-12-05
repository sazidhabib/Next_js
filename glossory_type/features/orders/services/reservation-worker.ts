import { and, eq, isNotNull, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { cancelPendingOnlineOrder } from "./order-service";

export interface ReleaseExpiredReservationsResult {
  scanned: number;
  released: number;
  orderNumbers: string[];
}

/**
 * Cancels unpaid PENDING_PAYMENT orders whose 15-minute reservation window
 * has elapsed, atomically releasing reserved_qty back into sellable stock.
 */
export async function releaseExpiredReservations(
  now: Date = new Date()
): Promise<ReleaseExpiredReservationsResult> {
  const db = getDb();

  const expiredOrders = await db
    .select({
      orderNumber: orders.orderNumber,
    })
    .from(orders)
    .where(
      and(
        eq(orders.status, "PENDING_PAYMENT"),
        isNotNull(orders.reservationExpiresAt),
        lte(orders.reservationExpiresAt, now)
      )
    )
    .limit(100);

  const releasedNumbers: string[] = [];
  for (const row of expiredOrders) {
    await cancelPendingOnlineOrder(
      row.orderNumber,
      "Online payment window (15 min) expired; stock reservation released"
    );
    releasedNumbers.push(row.orderNumber);
  }

  return {
    scanned: expiredOrders.length,
    released: releasedNumbers.length,
    orderNumbers: releasedNumbers,
  };
}
