import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const attributeDataTypeEnum = pgEnum("attribute_data_type", [
  "select",
  "multi_select",
  "boolean",
  "number",
  "text",
]);

export const productStatusEnum = pgEnum("product_status", [
  "DRAFT",
  "ACTIVE",
  "ARCHIVED",
]);

export interface ProductMediaItem {
  key: string;
  url: string;
  alt: string;
}

export interface ProductRichSection {
  key: string;
  title: string;
  body: string;
}

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
    onDelete: "set null",
  }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  bannerImage: text("banner_image"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const brands = pgTable("brands", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const attributeDefinitions = pgTable("attribute_definitions", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  label: text("label").notNull(),
  dataType: attributeDataTypeEnum("data_type").notNull(),
  optionsJson: jsonb("options_json").$type<string[] | null>(),
  isFilterable: boolean("is_filterable").default(true).notNull(),
  isVariantAxis: boolean("is_variant_axis").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const categoryAttributes = pgTable(
  "category_attributes",
  {
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    attributeId: uuid("attribute_id")
      .notNull()
      .references(() => attributeDefinitions.id, { onDelete: "cascade" }),
    isRequired: boolean("is_required").default(false).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.categoryId, table.attributeId] })]
);

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  brandId: uuid("brand_id").references(() => brands.id, {
    onDelete: "set null",
  }),
  primaryCategoryId: uuid("primary_category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  status: productStatusEnum("status").default("DRAFT").notNull(),
  shortSummary: text("short_summary"),
  mediaJson: jsonb("media_json")
    .$type<ProductMediaItem[]>()
    .default([])
    .notNull(),
  richSectionsJson: jsonb("rich_sections_json")
    .$type<ProductRichSection[]>()
    .default([])
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    pricePaisa: integer("price_paisa").notNull(),
    compareAtPaisa: integer("compare_at_paisa"),
    optionValuesJson: jsonb("option_values_json")
      .$type<Record<string, string>>()
      .default({})
      .notNull(),
    stockQty: integer("stock_qty").default(0).notNull(),
    reservedQty: integer("reserved_qty").default(0).notNull(),
    lowStockThreshold: integer("low_stock_threshold").default(5).notNull(),
    batchNumber: text("batch_number"),
    expiryDate: date("expiry_date"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_variants_product_id").on(table.productId),
    index("idx_variants_expiry_date").on(table.expiryDate),
  ]
);

export const productAttributeValues = pgTable(
  "product_attribute_values",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    attributeId: uuid("attribute_id")
      .notNull()
      .references(() => attributeDefinitions.id, { onDelete: "cascade" }),
    value: text("value").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.productId, table.attributeId, table.value],
    }),
    index("idx_pav_attr_val").on(table.attributeId, table.value),
  ]
);
