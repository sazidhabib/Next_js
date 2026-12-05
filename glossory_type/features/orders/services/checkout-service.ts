import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  addresses,
  blockedPhones,
  cartItems,
  orderEvents,
  orderItems,
  orders,
  payments,
  products,
  productVariants,
  shippingZones,
} from "@/db/schema";
import { getCurrentSession } from "@/features/auth/services/session";
import { findActiveCartRecord } from "@/features/cart/services/cart-service";
import { initiateSslCommerzPayment } from "@/features/payments/services/sslcommerz-adapter";
import {
  AppError,
  ConflictError,
  ValidationError,
} from "@/lib/api-error";
import { isVariantSellable } from "@/lib/format";
import type { CheckoutInput } from "../types/schemas";
import {
  calculateShippingFeePaisa,
  generateOrderNumber,
} from "./order-logic";
import { cancelPendingOnlineOrder } from "./order-service";

export interface CheckoutOutcome {
  orderNumber: string;
  paymentMethod: "COD" | "SSLCOMMERZ";
  totalPaisa: number;
  redirectUrl: string;
}

export async function placeOrderFromCart(
  input: CheckoutInput
): Promise<CheckoutOutcome> {
  const db = getDb();
  const session = await getCurrentSession();

  // Check phone blocklist for COD abuse protection
  if (input.paymentMethod === "COD") {
    const blocked = await db
      .select({ phone: blockedPhones.phone })
      .from(blockedPhones)
      .where(eq(blockedPhones.phone, input.customerPhone))
      .limit(1);

    if (blocked[0]) {
      throw new AppError(
        403,
        "PHONE_BLOCKED",
        "Cash on Delivery is unavailable for this phone number. Please use online payment or contact support."
      );
    }
  }

  const activeCart = await findActiveCartRecord();
  if (!activeCart) {
    throw new ValidationError("Your shopping bag is empty");
  }

  const zoneRows = await db
    .select()
    .from(shippingZones)
    .where(
      and(
        eq(shippingZones.id, input.shippingZoneId),
        eq(shippingZones.isActive, true)
      )
    )
    .limit(1);

  const zone = zoneRows[0];
  if (!zone) {
    throw new ValidationError("Selected delivery zone is unavailable");
  }

  const now = new Date();
  const orderNumber = generateOrderNumber(now);
  const isOnline = input.paymentMethod === "SSLCOMMERZ";
  const reservationExpiresAt = isOnline
    ? new Date(now.getTime() + 15 * 60 * 1000)
    : null;

  const createdOrder = await db.transaction(async (tx) => {
    const itemsInCart = await tx
      .select({
        variantId: cartItems.variantId,
        qty: cartItems.qty,
      })
      .from(cartItems)
      .where(eq(cartItems.cartId, activeCart.id));

    if (itemsInCart.length === 0) {
      throw new ValidationError("Your shopping bag is empty");
    }

    const sortedVariantIds = itemsInCart
      .map((i) => i.variantId)
      .sort((a, b) => a.localeCompare(b));

    // Lock variant rows in deterministic UUID order to prevent deadlocks
    const lockedVariants = await tx
      .select({
        id: productVariants.id,
        productId: productVariants.productId,
        sku: productVariants.sku,
        pricePaisa: productVariants.pricePaisa,
        optionValuesJson: productVariants.optionValuesJson,
        stockQty: productVariants.stockQty,
        reservedQty: productVariants.reservedQty,
        expiryDate: productVariants.expiryDate,
        isActive: productVariants.isActive,
      })
      .from(productVariants)
      .where(inArray(productVariants.id, sortedVariantIds))
      .orderBy(asc(productVariants.id))
      .for("update");

    const variantMap = new Map(lockedVariants.map((v) => [v.id, v]));

    const productIds = Array.from(
      new Set(lockedVariants.map((v) => v.productId))
    );
    const productRows =
      productIds.length > 0
        ? await tx
            .select({
              id: products.id,
              name: products.name,
              status: products.status,
            })
            .from(products)
            .where(inArray(products.id, productIds))
        : [];
    const productMap = new Map(productRows.map((p) => [p.id, p]));

    const shortages: string[] = [];
    const preparedItems: Array<{
      productId: string;
      variantId: string;
      productNameSnapshot: string;
      variantLabelSnapshot: string;
      skuSnapshot: string;
      unitPricePaisa: number;
      qty: number;
      lineTotalPaisa: number;
    }> = [];

    for (const cartItem of itemsInCart) {
      const variant = variantMap.get(cartItem.variantId);
      const product = variant ? productMap.get(variant.productId) : undefined;

      if (!variant || !product || product.status !== "ACTIVE") {
        shortages.push("One or more items in your bag are no longer available");
        continue;
      }

      const sellable = isVariantSellable(
        {
          isActive: variant.isActive,
          stockQty: variant.stockQty,
          reservedQty: variant.reservedQty,
          expiryDate: variant.expiryDate,
        },
        now
      );

      const available = Math.max(0, variant.stockQty - variant.reservedQty);
      if (!sellable || cartItem.qty > available) {
        shortages.push(
          `${product.name} (${variant.sku}): requested ${cartItem.qty}, available ${sellable ? available : 0}`
        );
        continue;
      }

      const optionVals = Object.values(variant.optionValuesJson ?? {})
        .map((s) => s.trim())
        .filter(Boolean);
      const variantLabelSnapshot =
        optionVals.length > 0 ? optionVals.join(" · ") : variant.sku;

      preparedItems.push({
        productId: product.id,
        variantId: variant.id,
        productNameSnapshot: product.name,
        variantLabelSnapshot,
        skuSnapshot: variant.sku,
        unitPricePaisa: variant.pricePaisa,
        qty: cartItem.qty,
        lineTotalPaisa: variant.pricePaisa * cartItem.qty,
      });
    }

    if (shortages.length > 0) {
      throw new ConflictError(
        `Insufficient stock for: ${shortages.join("; ")}`
      );
    }

    // Mutate stock in deterministic order
    for (const item of [...preparedItems].sort((a, b) =>
      a.variantId.localeCompare(b.variantId)
    )) {
      if (isOnline) {
        await tx
          .update(productVariants)
          .set({
            reservedQty: sql`${productVariants.reservedQty} + ${item.qty}`,
            updatedAt: now,
          })
          .where(eq(productVariants.id, item.variantId));
      } else {
        await tx
          .update(productVariants)
          .set({
            stockQty: sql`${productVariants.stockQty} - ${item.qty}`,
            updatedAt: now,
          })
          .where(eq(productVariants.id, item.variantId));
      }
    }

    const subtotalPaisa = preparedItems.reduce(
      (sum, item) => sum + item.lineTotalPaisa,
      0
    );
    const shippingFeePaisa = calculateShippingFeePaisa(subtotalPaisa, zone);
    const totalPaisa = subtotalPaisa + shippingFeePaisa;
    const initialStatus = isOnline ? "PENDING_PAYMENT" : "PENDING_CONFIRMATION";

    const [insertedOrder] = await tx
      .insert(orders)
      .values({
        orderNumber,
        userId: session?.user.id ?? null,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        shippingZoneId: zone.id,
        shippingAddressJson: {
          recipientName: input.customerName,
          phone: input.customerPhone,
          division: input.division,
          district: input.district,
          area: input.area,
          streetAddress: input.streetAddress,
        },
        subtotalPaisa,
        shippingFeePaisa,
        discountPaisa: 0,
        totalPaisa,
        paymentMethod: input.paymentMethod,
        status: initialStatus,
        reservationExpiresAt,
        notes: input.notes,
      })
      .returning({
        id: orders.id,
        orderNumber: orders.orderNumber,
        totalPaisa: orders.totalPaisa,
      });

    await tx.insert(orderItems).values(
      preparedItems.map((item) => ({
        orderId: insertedOrder.id,
        ...item,
      }))
    );

    await tx.insert(orderEvents).values({
      orderId: insertedOrder.id,
      fromStatus: null,
      toStatus: initialStatus,
      note: isOnline
        ? "Order created; awaiting online payment confirmation"
        : "Cash on Delivery order placed; awaiting confirmation",
      actorUserId: session?.user.id ?? null,
    });

    await tx.insert(payments).values({
      orderId: insertedOrder.id,
      provider: input.paymentMethod,
      amountPaisa: totalPaisa,
      currency: "BDT",
      status: "INITIATED",
    });

    await tx.delete(cartItems).where(eq(cartItems.cartId, activeCart.id));

    if (session && input.saveAddress) {
      await tx.insert(addresses).values({
        userId: session.user.id,
        label: "Delivery Address",
        recipientName: input.customerName,
        phone: input.customerPhone,
        division: input.division,
        district: input.district,
        area: input.area,
        streetAddress: input.streetAddress,
        isDefault: false,
      });
    }

    return {
      orderNumber: insertedOrder.orderNumber,
      totalPaisa: insertedOrder.totalPaisa,
      productSummary: preparedItems
        .map((i) => i.productNameSnapshot)
        .slice(0, 3)
        .join(", "),
    };
  });

  if (!isOnline) {
    return {
      orderNumber: createdOrder.orderNumber,
      paymentMethod: "COD",
      totalPaisa: createdOrder.totalPaisa,
      redirectUrl: `/order/confirmed?order=${encodeURIComponent(createdOrder.orderNumber)}&method=COD`,
    };
  }

  try {
    const gateway = await initiateSslCommerzPayment({
      orderNumber: createdOrder.orderNumber,
      totalPaisa: createdOrder.totalPaisa,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      district: input.district,
      area: input.area,
      streetAddress: input.streetAddress,
      productSummary: createdOrder.productSummary,
    });

    return {
      orderNumber: createdOrder.orderNumber,
      paymentMethod: "SSLCOMMERZ",
      totalPaisa: createdOrder.totalPaisa,
      redirectUrl: gateway.gatewayUrl,
    };
  } catch (error) {
    await cancelPendingOnlineOrder(
      createdOrder.orderNumber,
      "Payment gateway initiation failed"
    );
    throw error;
  }
}
