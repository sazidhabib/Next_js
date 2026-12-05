import "dotenv/config";
import { randomUUID } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/db";
import {
  attributeDefinitions,
  categories,
  categoryAttributes,
  orderItems,
  orders,
  payments,
  products,
  productVariants,
  shippingZones,
} from "@/db/schema";
import { getEffectiveCategoryAttributes } from "@/features/catalog/services/category-service";
import { releaseExpiredReservations } from "@/features/orders/services/reservation-worker";

const RUN_DB_TESTS = Boolean(
  process.env.RUN_DB_INTEGRATION === "1" && process.env.DATABASE_URL
);

describe.skipIf(!RUN_DB_TESTS)("PostgreSQL Commerce Integration Tests", () => {
  const createdCategoryIds: string[] = [];
  const createdAttrIds: string[] = [];
  const createdProductIds: string[] = [];
  const createdOrderIds: string[] = [];
  const createdZoneIds: string[] = [];

  afterAll(async () => {
    try {
      const db = getDb();
      for (const orderId of createdOrderIds) {
        await db.delete(orders).where(eq(orders.id, orderId));
      }
      for (const prodId of createdProductIds) {
        await db.delete(products).where(eq(products.id, prodId));
      }
      for (const attrId of createdAttrIds) {
        await db
          .delete(attributeDefinitions)
          .where(eq(attributeDefinitions.id, attrId));
      }
      for (const catId of createdCategoryIds.reverse()) {
        await db.delete(categories).where(eq(categories.id, catId));
      }
      for (const zoneId of createdZoneIds) {
        await db.delete(shippingZones).where(eq(shippingZones.id, zoneId));
      }
    } finally {
      await closeDb();
    }
  });

  it("resolves inherited category attributes from PostgreSQL", async () => {
    const db = getDb();
    const suffix = randomUUID().slice(0, 8);

    const [parentCat] = await db
      .insert(categories)
      .values({
        slug: `int-parent-${suffix}`,
        name: `Integration Parent ${suffix}`,
        sortOrder: 1,
        isActive: true,
      })
      .returning({ id: categories.id });
    createdCategoryIds.push(parentCat.id);

    const [childCat] = await db
      .insert(categories)
      .values({
        parentId: parentCat.id,
        slug: `int-child-${suffix}`,
        name: `Integration Child ${suffix}`,
        sortOrder: 1,
        isActive: true,
      })
      .returning({ id: categories.id });
    createdCategoryIds.push(childCat.id);

    const [attr] = await db
      .insert(attributeDefinitions)
      .values({
        code: `int_attr_${suffix}`,
        label: "Integration Cert",
        dataType: "boolean",
        optionsJson: null,
        isFilterable: true,
        isVariantAxis: false,
      })
      .returning({ id: attributeDefinitions.id });
    createdAttrIds.push(attr.id);

    await db.insert(categoryAttributes).values({
      categoryId: parentCat.id,
      attributeId: attr.id,
      isRequired: true,
      sortOrder: 1,
    });

    const effective = await getEffectiveCategoryAttributes(childCat.id);
    expect(effective).toHaveLength(1);
    expect(effective[0].attribute.id).toBe(attr.id);
    expect(effective[0].isInherited).toBe(true);
    expect(effective[0].isRequired).toBe(true);
  });

  it("prevents concurrent overselling using SELECT ... FOR UPDATE", async () => {
    const db = getDb();
    const suffix = randomUUID().slice(0, 8);

    const [cat] = await db
      .insert(categories)
      .values({
        slug: `int-lock-cat-${suffix}`,
        name: `Lock Cat ${suffix}`,
        isActive: true,
      })
      .returning({ id: categories.id });
    createdCategoryIds.push(cat.id);

    const [prod] = await db
      .insert(products)
      .values({
        slug: `int-lock-prod-${suffix}`,
        name: `Lock Product ${suffix}`,
        primaryCategoryId: cat.id,
        status: "ACTIVE",
      })
      .returning({ id: products.id });
    createdProductIds.push(prod.id);

    const [variant] = await db
      .insert(productVariants)
      .values({
        productId: prod.id,
        sku: `INT-LOCK-${suffix}`,
        pricePaisa: 100000,
        stockQty: 1,
        reservedQty: 0,
        isActive: true,
      })
      .returning({ id: productVariants.id });

    async function attemptDecrement(): Promise<boolean> {
      return db.transaction(async (tx) => {
        const [locked] = await tx
          .select({
            id: productVariants.id,
            stockQty: productVariants.stockQty,
            reservedQty: productVariants.reservedQty,
          })
          .from(productVariants)
          .where(eq(productVariants.id, variant.id))
          .orderBy(asc(productVariants.id))
          .for("update");

        if (!locked || locked.stockQty - locked.reservedQty < 1) {
          return false;
        }

        await tx
          .update(productVariants)
          .set({ stockQty: sql`${productVariants.stockQty} - 1` })
          .where(eq(productVariants.id, variant.id));

        return true;
      });
    }

    const [r1, r2] = await Promise.all([attemptDecrement(), attemptDecrement()]);
    expect([r1, r2].filter(Boolean)).toHaveLength(1);

    const [finalVariant] = await db
      .select({ stockQty: productVariants.stockQty })
      .from(productVariants)
      .where(eq(productVariants.id, variant.id));

    expect(finalVariant.stockQty).toBe(0);
  });

  it("releases reservedQty when PENDING_PAYMENT reservations expire", async () => {
    const db = getDb();
    const suffix = randomUUID().slice(0, 8);

    const [cat] = await db
      .insert(categories)
      .values({
        slug: `int-res-cat-${suffix}`,
        name: `Res Cat ${suffix}`,
        isActive: true,
      })
      .returning({ id: categories.id });
    createdCategoryIds.push(cat.id);

    const [prod] = await db
      .insert(products)
      .values({
        slug: `int-res-prod-${suffix}`,
        name: `Res Product ${suffix}`,
        primaryCategoryId: cat.id,
        status: "ACTIVE",
      })
      .returning({ id: products.id, name: products.name });
    createdProductIds.push(prod.id);

    const [variant] = await db
      .insert(productVariants)
      .values({
        productId: prod.id,
        sku: `INT-RES-${suffix}`,
        pricePaisa: 85000,
        stockQty: 5,
        reservedQty: 2,
        isActive: true,
      })
      .returning({ id: productVariants.id });

    const [zone] = await db
      .insert(shippingZones)
      .values({
        code: `INT_ZONE_${suffix.toUpperCase()}`,
        name: "Integration Zone",
        feePaisa: 7000,
        estimatedDays: "1-2 days",
      })
      .returning({ id: shippingZones.id });
    createdZoneIds.push(zone.id);

    const orderNumber = `GLS-INT-${suffix.toUpperCase()}`;
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber,
        customerName: "Test Shopper",
        customerPhone: "01712345678",
        shippingZoneId: zone.id,
        shippingAddressJson: {
          recipientName: "Test Shopper",
          phone: "01712345678",
          division: "Dhaka",
          district: "Dhaka",
          area: "Banani",
          streetAddress: "Road 11",
        },
        subtotalPaisa: 170000,
        shippingFeePaisa: 7000,
        discountPaisa: 0,
        totalPaisa: 177000,
        paymentMethod: "SSLCOMMERZ",
        status: "PENDING_PAYMENT",
        reservationExpiresAt: new Date(Date.now() - 60_000),
      })
      .returning({ id: orders.id });
    createdOrderIds.push(order.id);

    await db.insert(orderItems).values({
      orderId: order.id,
      productId: prod.id,
      variantId: variant.id,
      productNameSnapshot: prod.name,
      variantLabelSnapshot: "Standard",
      skuSnapshot: `INT-RES-${suffix}`,
      unitPricePaisa: 85000,
      qty: 2,
      lineTotalPaisa: 170000,
    });

    await db.insert(payments).values({
      orderId: order.id,
      provider: "SSLCOMMERZ",
      amountPaisa: 177000,
      currency: "BDT",
      status: "INITIATED",
    });

    const result = await releaseExpiredReservations();
    expect(result.orderNumbers).toContain(orderNumber);

    const [updatedOrder] = await db
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(updatedOrder.status).toBe("CANCELLED");

    const [updatedVariant] = await db
      .select({ stockQty: productVariants.stockQty, reservedQty: productVariants.reservedQty })
      .from(productVariants)
      .where(eq(productVariants.id, variant.id));
    expect(updatedVariant.stockQty).toBe(5);
    expect(updatedVariant.reservedQty).toBe(0);
  });
});
