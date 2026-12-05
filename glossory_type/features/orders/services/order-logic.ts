import { randomBytes } from "node:crypto";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "PACKED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type OrderStockAction =
  | "COMMIT_RESERVATION"
  | "RELEASE_RESERVATION"
  | "RESTOCK"
  | "NONE";

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["CONFIRMED", "CANCELLED"],
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

/**
 * Computes shipping fee in integer paisa, applying optional free-delivery threshold.
 */
export function calculateShippingFeePaisa(
  subtotalPaisa: number,
  zone: { feePaisa: number; freeOverPaisa: number | null }
): number {
  if (subtotalPaisa <= 0) {
    return 0;
  }
  if (zone.freeOverPaisa !== null && subtotalPaisa >= zone.freeOverPaisa) {
    return 0;
  }
  return zone.feePaisa;
}

const ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a readable, collision-resistant order number: GLS-YYYYMMDD-XXXXXX.
 */
export function generateOrderNumber(now: Date = new Date()): string {
  const datePart = now.toISOString().slice(0, 10).replaceAll("-", "");
  const bytes = randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += ORDER_CODE_ALPHABET[bytes[i] % ORDER_CODE_ALPHABET.length];
  }
  return `GLS-${datePart}-${suffix}`;
}

export function getAllowedNextStatuses(from: OrderStatus): OrderStatus[] {
  return ALLOWED_ORDER_TRANSITIONS[from];
}

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

/**
 * Determines the inventory stock mutation required when an order transitions status.
 */
export function getStockActionForTransition(
  from: OrderStatus,
  to: OrderStatus
): OrderStockAction {
  if (!canTransitionOrderStatus(from, to)) {
    return "NONE";
  }

  if (from === "PENDING_PAYMENT" && to === "CONFIRMED") {
    return "COMMIT_RESERVATION";
  }

  if (from === "PENDING_PAYMENT" && to === "CANCELLED") {
    return "RELEASE_RESERVATION";
  }

  if (
    (from === "PENDING_CONFIRMATION" ||
      from === "CONFIRMED" ||
      from === "PACKED" ||
      from === "SHIPPED" ||
      from === "DELIVERED") &&
    (to === "CANCELLED" || to === "RETURNED")
  ) {
    return "RESTOCK";
  }

  return "NONE";
}

/**
 * Strictly validates that SSLCommerz paid amount and BDT currency match our order total.
 */
export function verifySslCommerzAmountParity(input: {
  expectedTotalPaisa: number;
  paidAmount: string | number;
  currency: string;
}): boolean {
  if (input.currency.trim().toUpperCase() !== "BDT") {
    return false;
  }
  const numericAmount = Number(input.paidAmount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return false;
  }
  const paidPaisa = Math.round(numericAmount * 100);
  return paidPaisa === input.expectedTotalPaisa;
}
