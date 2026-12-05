import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lte,
  ne,
  or,
} from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributeDefinitions,
  brands,
  categories,
  orders,
  productAttributeValues,
  type ProductMediaItem,
  type ProductRichSection,
  products,
  productVariants,
} from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/api-error";
import type { UpsertProductInput } from "../types/schemas";
import {
  type EffectiveCategoryAttribute,
  validateAttributeValues,
} from "./category-logic";
import { getEffectiveCategoryAttributes } from "./category-service";

export interface AdminProductListItem {
  id: string;
  slug: string;
  name: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  categoryId: string;
  categoryName: string;
  brandId: string | null;
  brandName: string | null;
  thumbnailUrl: string | null;
  variantCount: number;
  minPricePaisa: number;
  maxPricePaisa: number;
  totalStockQty: number;
  hasLowStock: boolean;
  earliestExpiryDate: string | null;
  updatedAt: string;
}

export interface AdminProductDetail {
  id: string;
  slug: string;
  name: string;
  brandId: string | null;
  primaryCategoryId: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  shortSummary: string | null;
  mediaJson: ProductMediaItem[];
  richSectionsJson: ProductRichSection[];
  variants: Array<{
    id: string;
    sku: string;
    pricePaisa: number;
    compareAtPaisa: number | null;
    optionValuesJson: Record<string, string>;
    stockQty: number;
    reservedQty: number;
    lowStockThreshold: number;
    batchNumber: string | null;
    expiryDate: string | null;
    isActive: boolean;
  }>;
  attributeValues: Array<{
    attributeId: string;
    values: string[];
  }>;
  effectiveAttributes: EffectiveCategoryAttribute[];
}

export interface AdminDashboardOverview {
  counts: {
    totalProducts: number;
    activeProducts: number;
    totalCategories: number;
    totalAttributes: number;
    lowStockCount: number;
    expiringSoonCount: number;
    ordersToday: number;
    pendingConfirmationCount: number;
    codTotalPaisa: number;
    onlinePaidPaisa: number;
  };
  lowStockVariants: Array<{
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    stockQty: number;
    lowStockThreshold: number;
  }>;
  expiringSoonVariants: Array<{
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    batchNumber: string | null;
    expiryDate: string;
    isExpired: boolean;
  }>;
}

export async function listAdminProducts(filters?: {
  search?: string;
  categoryId?: string;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
}): Promise<AdminProductListItem[]> {
  const db = getDb();

  const conditions = [];
  if (filters?.status) {
    conditions.push(eq(products.status, filters.status));
  }
  if (filters?.categoryId) {
    conditions.push(eq(products.primaryCategoryId, filters.categoryId));
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const pattern = `%${filters.search.trim()}%`;
    conditions.push(
      or(ilike(products.name, pattern), ilike(products.slug, pattern))
    );
  }

  const productRows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      status: products.status,
      mediaJson: products.mediaJson,
      categoryId: categories.id,
      categoryName: categories.name,
      brandId: brands.id,
      brandName: brands.name,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .innerJoin(categories, eq(products.primaryCategoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(products.updatedAt));

  if (productRows.length === 0) {
    return [];
  }

  const productIds = productRows.map((p) => p.id);
  const variantRows = await db
    .select({
      productId: productVariants.productId,
      pricePaisa: productVariants.pricePaisa,
      stockQty: productVariants.stockQty,
      lowStockThreshold: productVariants.lowStockThreshold,
      expiryDate: productVariants.expiryDate,
      isActive: productVariants.isActive,
    })
    .from(productVariants)
    .where(inArray(productVariants.productId, productIds));

  const variantsByProduct = new Map<string, typeof variantRows>();
  for (const v of variantRows) {
    const group = variantsByProduct.get(v.productId) ?? [];
    group.push(v);
    variantsByProduct.set(v.productId, group);
  }

  return productRows.map((p) => {
    const vars = variantsByProduct.get(p.id) ?? [];
    const prices = vars.map((v) => v.pricePaisa);
    const totalStockQty = vars.reduce((sum, v) => sum + v.stockQty, 0);
    const hasLowStock = vars.some(
      (v) => v.isActive && v.stockQty <= v.lowStockThreshold
    );
    const expiryDates = vars
      .map((v) => v.expiryDate)
      .filter((d): d is string => d !== null)
      .sort();

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      status: p.status,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      brandId: p.brandId,
      brandName: p.brandName,
      thumbnailUrl: p.mediaJson[0]?.url ?? null,
      variantCount: vars.length,
      minPricePaisa: prices.length > 0 ? Math.min(...prices) : 0,
      maxPricePaisa: prices.length > 0 ? Math.max(...prices) : 0,
      totalStockQty,
      hasLowStock,
      earliestExpiryDate: expiryDates[0] ?? null,
      updatedAt: p.updatedAt.toISOString(),
    };
  });
}

export async function getAdminProductById(
  id: string
): Promise<AdminProductDetail> {
  const db = getDb();

  const productRows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brandId: products.brandId,
      primaryCategoryId: products.primaryCategoryId,
      status: products.status,
      shortSummary: products.shortSummary,
      mediaJson: products.mediaJson,
      richSectionsJson: products.richSectionsJson,
    })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  const product = productRows[0];
  if (!product) {
    throw new NotFoundError("Product not found");
  }

  const [variantRows, attrRows, effectiveAttributes] = await Promise.all([
    db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        pricePaisa: productVariants.pricePaisa,
        compareAtPaisa: productVariants.compareAtPaisa,
        optionValuesJson: productVariants.optionValuesJson,
        stockQty: productVariants.stockQty,
        reservedQty: productVariants.reservedQty,
        lowStockThreshold: productVariants.lowStockThreshold,
        batchNumber: productVariants.batchNumber,
        expiryDate: productVariants.expiryDate,
        isActive: productVariants.isActive,
      })
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.createdAt)),
    db
      .select({
        attributeId: productAttributeValues.attributeId,
        value: productAttributeValues.value,
      })
      .from(productAttributeValues)
      .where(eq(productAttributeValues.productId, id)),
    getEffectiveCategoryAttributes(product.primaryCategoryId),
  ]);

  const groupedAttrs = new Map<string, string[]>();
  for (const row of attrRows) {
    const list = groupedAttrs.get(row.attributeId) ?? [];
    list.push(row.value);
    groupedAttrs.set(row.attributeId, list);
  }

  return {
    ...product,
    variants: variantRows,
    attributeValues: Array.from(groupedAttrs.entries()).map(
      ([attributeId, values]) => ({
        attributeId,
        values,
      })
    ),
    effectiveAttributes,
  };
}

async function validateProductReferencesAndAttributes(
  input: UpsertProductInput
): Promise<Array<{ attributeId: string; value: string }>> {
  const db = getDb();

  if (input.brandId) {
    const brandRows = await db
      .select({ id: brands.id })
      .from(brands)
      .where(eq(brands.id, input.brandId))
      .limit(1);
    if (!brandRows[0]) {
      throw new ValidationError("Selected brand does not exist");
    }
  }

  const effectiveAttrs = await getEffectiveCategoryAttributes(
    input.primaryCategoryId
  );
  const validation = validateAttributeValues(
    effectiveAttrs,
    input.attributeValues
  );

  if (!validation.valid) {
    throw new ValidationError("Invalid product attributes", validation.errors);
  }

  // Ensure SKUs within the same submission are unique
  const seenSkus = new Set<string>();
  for (const variant of input.variants) {
    const normalizedSku = variant.sku.toUpperCase();
    if (seenSkus.has(normalizedSku)) {
      throw new ValidationError(
        `Duplicate SKU "${variant.sku}" within product variants`
      );
    }
    seenSkus.add(normalizedSku);
  }

  return validation.normalizedRows;
}

export async function createProduct(
  input: UpsertProductInput
): Promise<AdminProductDetail> {
  const db = getDb();
  const normalizedAttrRows = await validateProductReferencesAndAttributes(input);

  const createdId = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(products)
      .values({
        name: input.name,
        slug: input.slug,
        brandId: input.brandId,
        primaryCategoryId: input.primaryCategoryId,
        status: input.status,
        shortSummary: input.shortSummary,
        mediaJson: input.mediaJson,
        richSectionsJson: input.richSectionsJson,
      })
      .returning({ id: products.id });

    if (normalizedAttrRows.length > 0) {
      await tx.insert(productAttributeValues).values(
        normalizedAttrRows.map((row) => ({
          productId: inserted.id,
          attributeId: row.attributeId,
          value: row.value,
        }))
      );
    }

    await tx.insert(productVariants).values(
      input.variants.map((variant) => ({
        productId: inserted.id,
        sku: variant.sku,
        pricePaisa: variant.pricePaisa,
        compareAtPaisa: variant.compareAtPaisa,
        optionValuesJson: variant.optionValuesJson,
        stockQty: variant.stockQty,
        reservedQty: 0,
        lowStockThreshold: variant.lowStockThreshold,
        batchNumber: variant.batchNumber,
        expiryDate: variant.expiryDate,
        isActive: variant.isActive,
      }))
    );

    return inserted.id;
  });

  return getAdminProductById(createdId);
}

export async function updateProduct(
  id: string,
  input: UpsertProductInput
): Promise<AdminProductDetail> {
  const db = getDb();

  const existingRows = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!existingRows[0]) {
    throw new NotFoundError("Product not found");
  }

  const normalizedAttrRows = await validateProductReferencesAndAttributes(input);

  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        name: input.name,
        slug: input.slug,
        brandId: input.brandId,
        primaryCategoryId: input.primaryCategoryId,
        status: input.status,
        shortSummary: input.shortSummary,
        mediaJson: input.mediaJson,
        richSectionsJson: input.richSectionsJson,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id));

    await tx
      .delete(productAttributeValues)
      .where(eq(productAttributeValues.productId, id));

    if (normalizedAttrRows.length > 0) {
      await tx.insert(productAttributeValues).values(
        normalizedAttrRows.map((row) => ({
          productId: id,
          attributeId: row.attributeId,
          value: row.value,
        }))
      );
    }

    const existingVariants = await tx
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.productId, id));

    const existingVariantIds = new Set(existingVariants.map((v) => v.id));
    const retainedIds = new Set<string>();

    for (const variant of input.variants) {
      if (variant.id && existingVariantIds.has(variant.id)) {
        retainedIds.add(variant.id);
        await tx
          .update(productVariants)
          .set({
            sku: variant.sku,
            pricePaisa: variant.pricePaisa,
            compareAtPaisa: variant.compareAtPaisa,
            optionValuesJson: variant.optionValuesJson,
            stockQty: variant.stockQty,
            lowStockThreshold: variant.lowStockThreshold,
            batchNumber: variant.batchNumber,
            expiryDate: variant.expiryDate,
            isActive: variant.isActive,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productVariants.id, variant.id),
              eq(productVariants.productId, id)
            )
          );
      } else {
        await tx.insert(productVariants).values({
          productId: id,
          sku: variant.sku,
          pricePaisa: variant.pricePaisa,
          compareAtPaisa: variant.compareAtPaisa,
          optionValuesJson: variant.optionValuesJson,
          stockQty: variant.stockQty,
          reservedQty: 0,
          lowStockThreshold: variant.lowStockThreshold,
          batchNumber: variant.batchNumber,
          expiryDate: variant.expiryDate,
          isActive: variant.isActive,
        });
      }
    }

    const removedIds = existingVariants
      .map((v) => v.id)
      .filter((vid) => !retainedIds.has(vid));

    if (removedIds.length > 0) {
      await tx
        .delete(productVariants)
        .where(
          and(
            eq(productVariants.productId, id),
            inArray(productVariants.id, removedIds)
          )
        );
    }
  });

  return getAdminProductById(id);
}

export async function deleteProduct(id: string): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!existing[0]) {
    throw new NotFoundError("Product not found");
  }

  await db.delete(products).where(eq(products.id, id));
}

export async function getAdminDashboardOverview(): Promise<AdminDashboardOverview> {
  const db = getDb();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const startOfTodayUtc = new Date(`${todayStr}T00:00:00.000Z`);
  const sixtyDaysLaterStr = new Date(
    now.getTime() + 60 * 24 * 60 * 60 * 1000
  )
    .toISOString()
    .slice(0, 10);

  const [
    totalProductsRow,
    activeProductsRow,
    totalCategoriesRow,
    totalAttributesRow,
    activeVariants,
    expiringRows,
    ordersTodayRow,
    pendingConfirmationRow,
    revenueOrderRows,
  ] = await Promise.all([
    db.select({ total: count() }).from(products),
    db
      .select({ total: count() })
      .from(products)
      .where(eq(products.status, "ACTIVE")),
    db.select({ total: count() }).from(categories),
    db.select({ total: count() }).from(attributeDefinitions),
    db
      .select({
        variantId: productVariants.id,
        productId: products.id,
        productName: products.name,
        sku: productVariants.sku,
        stockQty: productVariants.stockQty,
        lowStockThreshold: productVariants.lowStockThreshold,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(productVariants.isActive, true)),
    db
      .select({
        variantId: productVariants.id,
        productId: products.id,
        productName: products.name,
        sku: productVariants.sku,
        batchNumber: productVariants.batchNumber,
        expiryDate: productVariants.expiryDate,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          eq(productVariants.isActive, true),
          isNotNull(productVariants.expiryDate),
          lte(productVariants.expiryDate, sixtyDaysLaterStr)
        )
      )
      .orderBy(asc(productVariants.expiryDate))
      .limit(15),
    db
      .select({ total: count() })
      .from(orders)
      .where(gte(orders.createdAt, startOfTodayUtc)),
    db
      .select({ total: count() })
      .from(orders)
      .where(eq(orders.status, "PENDING_CONFIRMATION")),
    db
      .select({
        paymentMethod: orders.paymentMethod,
        status: orders.status,
        totalPaisa: orders.totalPaisa,
      })
      .from(orders)
      .where(
        and(
          ne(orders.status, "CANCELLED"),
          ne(orders.status, "RETURNED"),
          ne(orders.status, "PENDING_PAYMENT")
        )
      ),
  ]);

  let codTotalPaisa = 0;
  let onlinePaidPaisa = 0;
  for (const row of revenueOrderRows) {
    if (row.paymentMethod === "COD") {
      codTotalPaisa += row.totalPaisa;
    } else if (row.paymentMethod === "SSLCOMMERZ") {
      onlinePaidPaisa += row.totalPaisa;
    }
  }

  const allLowStock = activeVariants
    .filter((v) => v.stockQty <= v.lowStockThreshold)
    .sort(
      (a, b) =>
        a.stockQty - a.lowStockThreshold - (b.stockQty - b.lowStockThreshold)
    );

  const expiringSoonVariants = expiringRows
    .filter((row): row is typeof row & { expiryDate: string } => row.expiryDate !== null)
    .map((row) => ({
      variantId: row.variantId,
      productId: row.productId,
      productName: row.productName,
      sku: row.sku,
      batchNumber: row.batchNumber,
      expiryDate: row.expiryDate,
      isExpired: row.expiryDate <= todayStr,
    }));

  return {
    counts: {
      totalProducts: Number(totalProductsRow[0]?.total ?? 0),
      activeProducts: Number(activeProductsRow[0]?.total ?? 0),
      totalCategories: Number(totalCategoriesRow[0]?.total ?? 0),
      totalAttributes: Number(totalAttributesRow[0]?.total ?? 0),
      lowStockCount: allLowStock.length,
      expiringSoonCount: expiringSoonVariants.length,
      ordersToday: Number(ordersTodayRow[0]?.total ?? 0),
      pendingConfirmationCount: Number(pendingConfirmationRow[0]?.total ?? 0),
      codTotalPaisa,
      onlinePaidPaisa,
    },
    lowStockVariants: allLowStock.slice(0, 15),
    expiringSoonVariants,
  };
}
