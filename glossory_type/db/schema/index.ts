import { relations } from "drizzle-orm";
import { addresses, blockedPhones, sessions, userRoleEnum, users } from "./auth";
import {
  attributeDataTypeEnum,
  attributeDefinitions,
  brands,
  categories,
  categoryAttributes,
  productAttributeValues,
  products,
  productStatusEnum,
  productVariants,
} from "./catalog";
import {
  cartItems,
  carts,
  orderEvents,
  orderItems,
  orders,
  orderStatusEnum,
  paymentMethodEnum,
  payments,
  paymentStatusEnum,
  shippingZones,
} from "./commerce";

export * from "./auth";
export * from "./catalog";
export * from "./commerce";

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  addresses: many(addresses),
  carts: many(carts),
  orders: many(orders),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, {
    fields: [addresses.userId],
    references: [users.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "category_hierarchy",
  }),
  children: many(categories, { relationName: "category_hierarchy" }),
  categoryAttributes: many(categoryAttributes),
  products: many(products),
}));

export const brandsRelations = relations(brands, ({ many }) => ({
  products: many(products),
}));

export const attributeDefinitionsRelations = relations(
  attributeDefinitions,
  ({ many }) => ({
    categoryAttributes: many(categoryAttributes),
    productAttributeValues: many(productAttributeValues),
  })
);

export const categoryAttributesRelations = relations(
  categoryAttributes,
  ({ one }) => ({
    category: one(categories, {
      fields: [categoryAttributes.categoryId],
      references: [categories.id],
    }),
    attribute: one(attributeDefinitions, {
      fields: [categoryAttributes.attributeId],
      references: [attributeDefinitions.id],
    }),
  })
);

export const productsRelations = relations(products, ({ one, many }) => ({
  brand: one(brands, {
    fields: [products.brandId],
    references: [brands.id],
  }),
  primaryCategory: one(categories, {
    fields: [products.primaryCategoryId],
    references: [categories.id],
  }),
  variants: many(productVariants),
  attributeValues: many(productAttributeValues),
}));

export const productVariantsRelations = relations(
  productVariants,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    cartItems: many(cartItems),
    orderItems: many(orderItems),
  })
);

export const productAttributeValuesRelations = relations(
  productAttributeValues,
  ({ one }) => ({
    product: one(products, {
      fields: [productAttributeValues.productId],
      references: [products.id],
    }),
    attribute: one(attributeDefinitions, {
      fields: [productAttributeValues.attributeId],
      references: [attributeDefinitions.id],
    }),
  })
);

export const cartsRelations = relations(carts, ({ one, many }) => ({
  user: one(users, {
    fields: [carts.userId],
    references: [users.id],
  }),
  items: many(cartItems),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, {
    fields: [cartItems.cartId],
    references: [carts.id],
  }),
  variant: one(productVariants, {
    fields: [cartItems.variantId],
    references: [productVariants.id],
  }),
}));

export const shippingZonesRelations = relations(shippingZones, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  shippingZone: one(shippingZones, {
    fields: [orders.shippingZoneId],
    references: [shippingZones.id],
  }),
  items: many(orderItems),
  events: many(orderEvents),
  payments: many(payments),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [orderItems.variantId],
    references: [productVariants.id],
  }),
}));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, {
    fields: [orderEvents.orderId],
    references: [orders.id],
  }),
  actor: one(users, {
    fields: [orderEvents.actorUserId],
    references: [users.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
}));

export const schema = {
  userRoleEnum,
  users,
  sessions,
  addresses,
  blockedPhones,
  attributeDataTypeEnum,
  productStatusEnum,
  categories,
  brands,
  attributeDefinitions,
  categoryAttributes,
  products,
  productVariants,
  productAttributeValues,
  paymentMethodEnum,
  paymentStatusEnum,
  orderStatusEnum,
  shippingZones,
  carts,
  cartItems,
  orders,
  orderItems,
  orderEvents,
  payments,
  usersRelations,
  sessionsRelations,
  addressesRelations,
  categoriesRelations,
  brandsRelations,
  attributeDefinitionsRelations,
  categoryAttributesRelations,
  productsRelations,
  productVariantsRelations,
  productAttributeValuesRelations,
  cartsRelations,
  cartItemsRelations,
  shippingZonesRelations,
  ordersRelations,
  orderItemsRelations,
  orderEventsRelations,
  paymentsRelations,
};
