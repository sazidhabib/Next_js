import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { products, productVariants } from "./catalog";

export const paymentMethodEnum = pgEnum("payment_method", [
  "COD",
  "SSLCOMMERZ",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "INITIATED",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "PENDING_PAYMENT",
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
]);

export interface ShippingAddressSnapshot {
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  streetAddress: string;
}

export const shippingZones = pgTable("shipping_zones", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  feePaisa: integer("fee_paisa").notNull(),
  freeOverPaisa: integer("free_over_paisa"),
  estimatedDays: text("estimated_days").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const carts = pgTable("carts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  cartToken: text("cart_token").unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    qty: integer("qty").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("idx_cart_items_cart_variant").on(
      table.cartId,
      table.variantId
    ),
  ]
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email"),
    shippingZoneId: uuid("shipping_zone_id")
      .notNull()
      .references(() => shippingZones.id, { onDelete: "restrict" }),
    shippingAddressJson: jsonb("shipping_address_json")
      .$type<ShippingAddressSnapshot>()
      .notNull(),
    subtotalPaisa: integer("subtotal_paisa").notNull(),
    shippingFeePaisa: integer("shipping_fee_paisa").notNull(),
    discountPaisa: integer("discount_paisa").default(0).notNull(),
    totalPaisa: integer("total_paisa").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    status: orderStatusEnum("status").notNull(),
    courierName: text("courier_name"),
    trackingCode: text("tracking_code"),
    reservationExpiresAt: timestamp("reservation_expires_at", {
      withTimezone: true,
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_orders_number_phone").on(table.orderNumber, table.customerPhone),
    index("idx_orders_status").on(table.status),
    index("idx_orders_reservation_expires_at").on(table.reservationExpiresAt),
  ]
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  variantId: uuid("variant_id").references(() => productVariants.id, {
    onDelete: "set null",
  }),
  productNameSnapshot: text("product_name_snapshot").notNull(),
  variantLabelSnapshot: text("variant_label_snapshot").notNull(),
  skuSnapshot: text("sku_snapshot").notNull(),
  unitPricePaisa: integer("unit_price_paisa").notNull(),
  qty: integer("qty").notNull(),
  lineTotalPaisa: integer("line_total_paisa").notNull(),
});

export const orderEvents = pgTable("order_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: orderStatusEnum("from_status"),
  toStatus: orderStatusEnum("to_status").notNull(),
  note: text("note"),
  actorUserId: uuid("actor_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  gatewayTxnId: text("gateway_txn_id").unique(),
  amountPaisa: integer("amount_paisa").notNull(),
  currency: text("currency").default("BDT").notNull(),
  status: paymentStatusEnum("status").notNull(),
  rawPayloadJson: jsonb("raw_payload_json").$type<Record<
    string,
    unknown
  > | null>(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
