import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  addresses,
  orderEvents,
  orderItems,
  orders,
  payments,
  productVariants,
  shippingZones,
  type ShippingAddressSnapshot,
} from "@/db/schema";
import { validateSslCommerzTransaction } from "@/features/payments/services/sslcommerz-adapter";
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/api-error";
import { normalizeBdPhone } from "@/lib/format";
import type {
  AdminTransitionOrderInput,
  CustomerAddressInput,
} from "../types/schemas";
import {
  canTransitionOrderStatus,
  getStockActionForTransition,
  type OrderStatus,
  verifySslCommerzAmountParity,
} from "./order-logic";

export interface PublicOrderDetail {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: "COD" | "SSLCOMMERZ";
  subtotalPaisa: number;
  shippingFeePaisa: number;
  discountPaisa: number;
  totalPaisa: number;
  shippingZoneName: string;
  shippingAddress: ShippingAddressSnapshot;
  courierName: string | null;
  trackingCode: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    variantLabel: string;
    sku: string;
    unitPricePaisa: number;
    qty: number;
    lineTotalPaisa: number;
  }>;
  events: Array<{
    id: string;
    toStatus: OrderStatus;
    note: string | null;
    createdAt: string;
  }>;
}

export interface AdminOrderListItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: "COD" | "SSLCOMMERZ";
  status: OrderStatus;
  totalPaisa: number;
  shippingZoneName: string;
  courierName: string | null;
  trackingCode: string | null;
  createdAt: string;
}

export interface AdminOrderDetail extends PublicOrderDetail {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  notes: string | null;
  payment: {
    provider: string;
    status: string;
    gatewayTxnId: string | null;
    verifiedAt: string | null;
  } | null;
}

export interface CustomerAddressRecord {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  streetAddress: string;
  isDefault: boolean;
}

/**
 * Verifies an SSLCommerz transaction via their Validation API and atomically
 * transitions the order from PENDING_PAYMENT -> CONFIRMED, committing reserved stock.
 */
export async function confirmOnlineOrderPayment(input: {
  orderNumber: string;
  valId: string;
  rawPayload: Record<string, unknown>;
}): Promise<{ confirmed: boolean; status: OrderStatus }> {
  const verified = await validateSslCommerzTransaction(input.valId);
  if (!verified.valid) {
    throw new AppError(
      400,
      "PAYMENT_INVALID",
      `SSLCommerz validation failed with status ${verified.status || "UNKNOWN"}`
    );
  }

  if (verified.tranId && verified.tranId !== input.orderNumber) {
    throw new AppError(
      400,
      "PAYMENT_ORDER_MISMATCH",
      "Validated transaction ID does not match order number"
    );
  }

  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const orderRows = await tx
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, input.orderNumber))
      .for("update");

    const order = orderRows[0];
    if (!order) {
      throw new NotFoundError("Order not found");
    }

    if (order.status === "CONFIRMED" || order.status === "PACKED" || order.status === "SHIPPED" || order.status === "DELIVERED") {
      return { confirmed: true, status: order.status };
    }

    if (order.status !== "PENDING_PAYMENT") {
      throw new ConflictError(
        `Order ${order.orderNumber} is in ${order.status} state and cannot be confirmed`
      );
    }

    if (
      !verifySslCommerzAmountParity({
        expectedTotalPaisa: order.totalPaisa,
        paidAmount: verified.amount,
        currency: verified.currency,
      })
    ) {
      throw new AppError(
        400,
        "PAYMENT_AMOUNT_MISMATCH",
        "Paid amount or currency does not match order total"
      );
    }

    const items = await tx
      .select({
        variantId: orderItems.variantId,
        qty: orderItems.qty,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    const variantIds = items
      .map((i) => i.variantId)
      .filter((id): id is string => id !== null)
      .sort((a, b) => a.localeCompare(b));

    if (variantIds.length > 0) {
      await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(inArray(productVariants.id, variantIds))
        .orderBy(asc(productVariants.id))
        .for("update");

      for (const item of items) {
        if (!item.variantId) continue;
        await tx
          .update(productVariants)
          .set({
            stockQty: sql`GREATEST(0, ${productVariants.stockQty} - ${item.qty})`,
            reservedQty: sql`GREATEST(0, ${productVariants.reservedQty} - ${item.qty})`,
            updatedAt: now,
          })
          .where(eq(productVariants.id, item.variantId));
      }
    }

    await tx
      .update(orders)
      .set({
        status: "CONFIRMED",
        reservationExpiresAt: null,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    await tx
      .update(payments)
      .set({
        status: "PAID",
        gatewayTxnId: verified.bankTranId || input.valId,
        rawPayloadJson: input.rawPayload,
        verifiedAt: now,
        updatedAt: now,
      })
      .where(eq(payments.orderId, order.id));

    await tx.insert(orderEvents).values({
      orderId: order.id,
      fromStatus: "PENDING_PAYMENT",
      toStatus: "CONFIRMED",
      note: `Online payment verified via SSLCommerz (${verified.bankTranId || input.valId})`,
      actorUserId: null,
    });

    return { confirmed: true, status: "CONFIRMED" as OrderStatus };
  });
}

/**
 * Cancels an unpaid PENDING_PAYMENT order and releases its reserved stock.
 */
export async function cancelPendingOnlineOrder(
  orderNumber: string,
  reason: string
): Promise<void> {
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    const orderRows = await tx
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .for("update");

    const order = orderRows[0];
    if (!order || order.status !== "PENDING_PAYMENT") {
      return;
    }

    const items = await tx
      .select({
        variantId: orderItems.variantId,
        qty: orderItems.qty,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    const variantIds = items
      .map((i) => i.variantId)
      .filter((id): id is string => id !== null)
      .sort((a, b) => a.localeCompare(b));

    if (variantIds.length > 0) {
      await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(inArray(productVariants.id, variantIds))
        .orderBy(asc(productVariants.id))
        .for("update");

      for (const item of items) {
        if (!item.variantId) continue;
        await tx
          .update(productVariants)
          .set({
            reservedQty: sql`GREATEST(0, ${productVariants.reservedQty} - ${item.qty})`,
            updatedAt: now,
          })
          .where(eq(productVariants.id, item.variantId));
      }
    }

    await tx
      .update(orders)
      .set({
        status: "CANCELLED",
        reservationExpiresAt: null,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    await tx
      .update(payments)
      .set({
        status: "CANCELLED",
        updatedAt: now,
      })
      .where(eq(payments.orderId, order.id));

    await tx.insert(orderEvents).values({
      orderId: order.id,
      fromStatus: "PENDING_PAYMENT",
      toStatus: "CANCELLED",
      note: reason,
      actorUserId: null,
    });
  });
}

async function hydratePublicOrderById(
  orderId: string
): Promise<PublicOrderDetail | null> {
  const db = getDb();

  const orderRows = await db
    .select({
      orderNumber: orders.orderNumber,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      subtotalPaisa: orders.subtotalPaisa,
      shippingFeePaisa: orders.shippingFeePaisa,
      discountPaisa: orders.discountPaisa,
      totalPaisa: orders.totalPaisa,
      shippingZoneName: shippingZones.name,
      shippingAddress: orders.shippingAddressJson,
      courierName: orders.courierName,
      trackingCode: orders.trackingCode,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(shippingZones, eq(orders.shippingZoneId, shippingZones.id))
    .where(eq(orders.id, orderId))
    .limit(1);

  const order = orderRows[0];
  if (!order) {
    return null;
  }

  const [items, events] = await Promise.all([
    db
      .select({
        id: orderItems.id,
        productName: orderItems.productNameSnapshot,
        variantLabel: orderItems.variantLabelSnapshot,
        sku: orderItems.skuSnapshot,
        unitPricePaisa: orderItems.unitPricePaisa,
        qty: orderItems.qty,
        lineTotalPaisa: orderItems.lineTotalPaisa,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId)),
    db
      .select({
        id: orderEvents.id,
        toStatus: orderEvents.toStatus,
        note: orderEvents.note,
        createdAt: orderEvents.createdAt,
      })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, orderId))
      .orderBy(asc(orderEvents.createdAt)),
  ]);

  return {
    ...order,
    createdAt: order.createdAt.toISOString(),
    items,
    events: events.map((ev) => ({
      ...ev,
      createdAt: ev.createdAt.toISOString(),
    })),
  };
}

/**
 * Dual-key public order tracker requiring both orderNumber and matching BD phone.
 */
export async function trackOrderByNumberAndPhone(
  orderNumber: string,
  phone: string
): Promise<PublicOrderDetail | null> {
  const db = getDb();
  const normalizedPhone = normalizeBdPhone(phone);
  const normalizedOrder = orderNumber.trim().toUpperCase();

  const rows = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.orderNumber, normalizedOrder),
        eq(orders.customerPhone, normalizedPhone)
      )
    )
    .limit(1);

  if (!rows[0]) {
    return null;
  }

  return hydratePublicOrderById(rows[0].id);
}

export async function listCustomerOrders(
  userId: string
): Promise<PublicOrderDetail[]> {
  const db = getDb();
  const rows = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(25);

  const hydrated = await Promise.all(
    rows.map((r) => hydratePublicOrderById(r.id))
  );

  return hydrated.filter((item): item is PublicOrderDetail => item !== null);
}

export async function listCustomerAddresses(
  userId: string
): Promise<CustomerAddressRecord[]> {
  const db = getDb();
  return db
    .select({
      id: addresses.id,
      label: addresses.label,
      recipientName: addresses.recipientName,
      phone: addresses.phone,
      division: addresses.division,
      district: addresses.district,
      area: addresses.area,
      streetAddress: addresses.streetAddress,
      isDefault: addresses.isDefault,
    })
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
}

export async function createCustomerAddress(
  userId: string,
  input: CustomerAddressInput
): Promise<CustomerAddressRecord> {
  const db = getDb();

  return db.transaction(async (tx) => {
    if (input.isDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }

    const [created] = await tx
      .insert(addresses)
      .values({
        userId,
        label: input.label,
        recipientName: input.recipientName,
        phone: input.phone,
        division: input.division,
        district: input.district,
        area: input.area,
        streetAddress: input.streetAddress,
        isDefault: input.isDefault,
      })
      .returning({
        id: addresses.id,
        label: addresses.label,
        recipientName: addresses.recipientName,
        phone: addresses.phone,
        division: addresses.division,
        district: addresses.district,
        area: addresses.area,
        streetAddress: addresses.streetAddress,
        isDefault: addresses.isDefault,
      });

    return created;
  });
}

export async function deleteCustomerAddress(
  userId: string,
  addressId: string
): Promise<void> {
  const db = getDb();
  const deleted = await db
    .delete(addresses)
    .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
    .returning({ id: addresses.id });

  if (!deleted[0]) {
    throw new NotFoundError("Address not found");
  }
}

export async function listAdminOrders(filters?: {
  status?: OrderStatus;
  paymentMethod?: "COD" | "SSLCOMMERZ";
  search?: string;
}): Promise<AdminOrderListItem[]> {
  const db = getDb();
  const conditions = [];

  if (filters?.status) {
    conditions.push(eq(orders.status, filters.status));
  }
  if (filters?.paymentMethod) {
    conditions.push(eq(orders.paymentMethod, filters.paymentMethod));
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const pattern = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(orders.orderNumber, pattern),
        ilike(orders.customerName, pattern),
        ilike(orders.customerPhone, pattern)
      )
    );
  }

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      customerName: orders.customerName,
      customerPhone: orders.customerPhone,
      paymentMethod: orders.paymentMethod,
      status: orders.status,
      totalPaisa: orders.totalPaisa,
      shippingZoneName: shippingZones.name,
      courierName: orders.courierName,
      trackingCode: orders.trackingCode,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(shippingZones, eq(orders.shippingZoneId, shippingZones.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt));

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getAdminOrderById(
  orderId: string
): Promise<AdminOrderDetail> {
  const db = getDb();
  const [base, extraRows, paymentRows] = await Promise.all([
    hydratePublicOrderById(orderId),
    db
      .select({
        id: orders.id,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        customerEmail: orders.customerEmail,
        notes: orders.notes,
      })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1),
    db
      .select({
        provider: payments.provider,
        status: payments.status,
        gatewayTxnId: payments.gatewayTxnId,
        verifiedAt: payments.verifiedAt,
      })
      .from(payments)
      .where(eq(payments.orderId, orderId))
      .limit(1),
  ]);

  if (!base || !extraRows[0]) {
    throw new NotFoundError("Order not found");
  }

  const pay = paymentRows[0];
  return {
    ...base,
    id: extraRows[0].id,
    customerName: extraRows[0].customerName,
    customerPhone: extraRows[0].customerPhone,
    customerEmail: extraRows[0].customerEmail,
    notes: extraRows[0].notes,
    payment: pay
      ? {
          provider: pay.provider,
          status: pay.status,
          gatewayTxnId: pay.gatewayTxnId,
          verifiedAt: pay.verifiedAt ? pay.verifiedAt.toISOString() : null,
        }
      : null,
  };
}

export async function transitionAdminOrderStatus(
  orderId: string,
  input: AdminTransitionOrderInput,
  actorUserId: string
): Promise<AdminOrderDetail> {
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update");

    const order = rows[0];
    if (!order) {
      throw new NotFoundError("Order not found");
    }

    if (!canTransitionOrderStatus(order.status, input.toStatus)) {
      throw new ValidationError(
        `Cannot transition order from ${order.status} to ${input.toStatus}`
      );
    }

    const stockAction = getStockActionForTransition(
      order.status,
      input.toStatus
    );

    if (stockAction !== "NONE") {
      const items = await tx
        .select({
          variantId: orderItems.variantId,
          qty: orderItems.qty,
        })
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      const variantIds = items
        .map((i) => i.variantId)
        .filter((id): id is string => id !== null)
        .sort((a, b) => a.localeCompare(b));

      if (variantIds.length > 0) {
        await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(inArray(productVariants.id, variantIds))
          .orderBy(asc(productVariants.id))
          .for("update");

        for (const item of items) {
          if (!item.variantId) continue;

          if (stockAction === "COMMIT_RESERVATION") {
            await tx
              .update(productVariants)
              .set({
                stockQty: sql`GREATEST(0, ${productVariants.stockQty} - ${item.qty})`,
                reservedQty: sql`GREATEST(0, ${productVariants.reservedQty} - ${item.qty})`,
                updatedAt: now,
              })
              .where(eq(productVariants.id, item.variantId));
          } else if (stockAction === "RELEASE_RESERVATION") {
            await tx
              .update(productVariants)
              .set({
                reservedQty: sql`GREATEST(0, ${productVariants.reservedQty} - ${item.qty})`,
                updatedAt: now,
              })
              .where(eq(productVariants.id, item.variantId));
          } else if (stockAction === "RESTOCK") {
            await tx
              .update(productVariants)
              .set({
                stockQty: sql`${productVariants.stockQty} + ${item.qty}`,
                updatedAt: now,
              })
              .where(eq(productVariants.id, item.variantId));
          }
        }
      }
    }

    await tx
      .update(orders)
      .set({
        status: input.toStatus,
        courierName:
          input.courierName !== undefined
            ? input.courierName
            : order.courierName,
        trackingCode:
          input.trackingCode !== undefined
            ? input.trackingCode
            : order.trackingCode,
        reservationExpiresAt:
          input.toStatus === "CONFIRMED" || input.toStatus === "CANCELLED"
            ? null
            : order.reservationExpiresAt,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    if (order.paymentMethod === "COD" && input.toStatus === "DELIVERED") {
      await tx
        .update(payments)
        .set({
          status: "PAID",
          verifiedAt: now,
          updatedAt: now,
        })
        .where(eq(payments.orderId, order.id));
    }

    await tx.insert(orderEvents).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: input.toStatus,
      note:
        input.note ||
        (input.trackingCode
          ? `Status updated to ${input.toStatus} (Tracking: ${input.trackingCode})`
          : `Status updated to ${input.toStatus}`),
      actorUserId,
    });
  });

  return getAdminOrderById(orderId);
}
