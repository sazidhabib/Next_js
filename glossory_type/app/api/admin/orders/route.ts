import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import type { OrderStatus } from "@/features/orders/services/order-logic";
import { listAdminOrders } from "@/features/orders/services/order-service";
import { handleApiError } from "@/lib/api-error";

const VALID_STATUSES: ReadonlySet<string> = new Set([
  "PENDING_PAYMENT",
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
]);

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const rawStatus = url.searchParams.get("status");
    const rawMethod = url.searchParams.get("paymentMethod");
    const search = url.searchParams.get("search") ?? undefined;

    const status =
      rawStatus && VALID_STATUSES.has(rawStatus)
        ? (rawStatus as OrderStatus)
        : undefined;
    const paymentMethod =
      rawMethod === "COD" || rawMethod === "SSLCOMMERZ" ? rawMethod : undefined;

    const orders = await listAdminOrders({ status, paymentMethod, search });
    return NextResponse.json({ orders }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
