import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributeDefinitions,
  brands,
  categories,
  categoryAttributes,
  productAttributeValues,
  type ProductMediaItem,
  type ProductRichSection,
  products,
  productVariants,
} from "@/db/schema";
import {
  type AttributeDefinitionRecord,
  type CategoryRecord,
  resolveEffectiveAttributes,
} from "@/features/catalog/services/category-logic";
import { isVariantSellable } from "@/lib/format";
import {
  buildCategoryBreadcrumbs,
  type CategoryBreadcrumb,
  computeProductCardSummary,
  getDescendantCategoryIds,
  type ParsedStorefrontFilters,
  resolveCategoryBySlugPath,
} from "./filter-logic";

export interface StorefrontNavCategory {
  id: string;
  name: string;
  slug: string;
  href: string;
  description: string | null;
  children: StorefrontNavCategory[];
}

export interface StorefrontProductCard {
  id: string;
  slug: string;
  name: string;
  shortSummary: string | null;
  brandName: string | null;
  categoryName: string;
  categoryHref: string;
  thumbnailUrl: string | null;
  minPricePaisa: number;
  maxPricePaisa: number;
  compareAtPaisa: number | null;
  discountPercent: number | null;
  inStock: boolean;
  variantCount: number;
  createdAt: string;
}

export interface StorefrontFacetOption {
  value: string;
  label: string;
  count: number;
}

export interface StorefrontCategoryFacet {
  code: string;
  label: string;
  dataType: "select" | "multi_select" | "boolean" | "number" | "text";
  isVariantAxis: boolean;
  options: StorefrontFacetOption[];
}

export interface StorefrontCategoryPageData {
  category: CategoryRecord;
  breadcrumbs: CategoryBreadcrumb[];
  subcategories: Array<{
    id: string;
    name: string;
    slug: string;
    href: string;
  }>;
  facets: StorefrontCategoryFacet[];
  products: StorefrontProductCard[];
}

export interface StorefrontProductVariant {
  id: string;
  sku: string;
  pricePaisa: number;
  compareAtPaisa: number | null;
  optionValuesJson: Record<string, string>;
  availableQty: number;
  sellable: boolean;
  batchNumber: string | null;
  expiryDate: string | null;
}

export interface StorefrontProductDetail {
  id: string;
  slug: string;
  name: string;
  shortSummary: string | null;
  brandName: string | null;
  category: CategoryRecord;
  breadcrumbs: CategoryBreadcrumb[];
  media: ProductMediaItem[];
  richSections: ProductRichSection[];
  variants: StorefrontProductVariant[];
  variantAxes: Array<{
    code: string;
    label: string;
    options: string[];
  }>;
  specs: Array<{
    code: string;
    label: string;
    values: string[];
  }>;
  relatedProducts: StorefrontProductCard[];
}

export interface HomePageData {
  topCategories: Array<{
    id: string;
    name: string;
    slug: string;
    href: string;
    description: string | null;
    productCount: number;
    children: Array<{
      id: string;
      name: string;
      href: string;
    }>;
  }>;
  newArrivals: StorefrontProductCard[];
  spotlights: Array<{
    categoryId: string;
    categoryName: string;
    categoryDescription: string | null;
    categoryHref: string;
    products: StorefrontProductCard[];
  }>;
}

async function fetchActiveCategories(): Promise<CategoryRecord[]> {
  const db = getDb();
  return db
    .select({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      bannerImage: categories.bannerImage,
      sortOrder: categories.sortOrder,
      isActive: categories.isActive,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

function buildNavNodes(
  allActive: CategoryRecord[],
  parentId: string | null,
  prefixPath: string,
  visited = new Set<string>()
): StorefrontNavCategory[] {
  return allActive
    .filter((cat) => cat.parentId === parentId && !visited.has(cat.id))
    .map((cat) => {
      const nextVisited = new Set(visited);
      nextVisited.add(cat.id);
      const href = `${prefixPath}/${cat.slug}`;
      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        href,
        description: cat.description,
        children: buildNavNodes(allActive, cat.id, href, nextVisited),
      };
    });
}

export async function getStorefrontNavigation(): Promise<
  StorefrontNavCategory[]
> {
  const activeCategories = await fetchActiveCategories();
  return buildNavNodes(activeCategories, null, "/c");
}

function buildCategoryHrefMap(
  allActive: CategoryRecord[]
): Map<string, string> {
  const map = new Map<string, string>();
  for (const cat of allActive) {
    const crumbs = buildCategoryBreadcrumbs(cat.id, allActive);
    const last = crumbs[crumbs.length - 1];
    map.set(cat.id, last ? last.href : `/c/${cat.slug}`);
  }
  return map;
}

interface HydratedProductRow {
  id: string;
  slug: string;
  name: string;
  shortSummary: string | null;
  primaryCategoryId: string;
  categoryName: string;
  brandName: string | null;
  mediaJson: ProductMediaItem[];
  createdAt: Date;
  variants: Array<{
    pricePaisa: number;
    compareAtPaisa: number | null;
    stockQty: number;
    reservedQty: number;
    expiryDate: string | null;
    optionValuesJson: Record<string, string>;
    isActive: boolean;
  }>;
  attributeValuesByAttrId: Map<string, string[]>;
}

async function hydrateActiveProducts(
  productRows: Array<{
    id: string;
    slug: string;
    name: string;
    shortSummary: string | null;
    primaryCategoryId: string;
    categoryName: string;
    brandName: string | null;
    mediaJson: ProductMediaItem[];
    createdAt: Date;
  }>
): Promise<HydratedProductRow[]> {
  if (productRows.length === 0) {
    return [];
  }

  const db = getDb();
  const productIds = productRows.map((p) => p.id);

  const [variantRows, attrValueRows] = await Promise.all([
    db
      .select({
        productId: productVariants.productId,
        pricePaisa: productVariants.pricePaisa,
        compareAtPaisa: productVariants.compareAtPaisa,
        stockQty: productVariants.stockQty,
        reservedQty: productVariants.reservedQty,
        expiryDate: productVariants.expiryDate,
        optionValuesJson: productVariants.optionValuesJson,
        isActive: productVariants.isActive,
      })
      .from(productVariants)
      .where(
        and(
          inArray(productVariants.productId, productIds),
          eq(productVariants.isActive, true)
        )
      ),
    db
      .select({
        productId: productAttributeValues.productId,
        attributeId: productAttributeValues.attributeId,
        value: productAttributeValues.value,
      })
      .from(productAttributeValues)
      .where(inArray(productAttributeValues.productId, productIds)),
  ]);

  const variantsByProduct = new Map<string, HydratedProductRow["variants"]>();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push({
      pricePaisa: v.pricePaisa,
      compareAtPaisa: v.compareAtPaisa,
      stockQty: v.stockQty,
      reservedQty: v.reservedQty,
      expiryDate: v.expiryDate,
      optionValuesJson: v.optionValuesJson,
      isActive: v.isActive,
    });
    variantsByProduct.set(v.productId, list);
  }

  const attrsByProduct = new Map<string, Map<string, string[]>>();
  for (const av of attrValueRows) {
    let prodMap = attrsByProduct.get(av.productId);
    if (!prodMap) {
      prodMap = new Map<string, string[]>();
      attrsByProduct.set(av.productId, prodMap);
    }
    const vals = prodMap.get(av.attributeId) ?? [];
    vals.push(av.value);
    prodMap.set(av.attributeId, vals);
  }

  return productRows
    .map((row) => ({
      ...row,
      variants: variantsByProduct.get(row.id) ?? [],
      attributeValuesByAttrId: attrsByProduct.get(row.id) ?? new Map(),
    }))
    .filter((row) => row.variants.length > 0);
}

function toProductCard(
  row: HydratedProductRow,
  hrefMap: Map<string, string>,
  now: Date
): StorefrontProductCard {
  const summary = computeProductCardSummary(row.variants, now);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortSummary: row.shortSummary,
    brandName: row.brandName,
    categoryName: row.categoryName,
    categoryHref: hrefMap.get(row.primaryCategoryId) ?? "/",
    thumbnailUrl: row.mediaJson[0]?.url ?? null,
    minPricePaisa: summary.minPricePaisa,
    maxPricePaisa: summary.maxPricePaisa,
    compareAtPaisa: summary.compareAtPaisa,
    discountPercent: summary.discountPercent,
    inStock: summary.inStock,
    variantCount: summary.variantCount,
    createdAt: row.createdAt.toISOString(),
  };
}

function applyPriceStockAndSort(
  cards: StorefrontProductCard[],
  filters: ParsedStorefrontFilters
): StorefrontProductCard[] {
  const filtered = cards.filter((card) => {
    if (filters.inStock && !card.inStock) {
      return false;
    }
    if (
      filters.minPricePaisa !== undefined &&
      card.minPricePaisa < filters.minPricePaisa
    ) {
      return false;
    }
    if (
      filters.maxPricePaisa !== undefined &&
      card.minPricePaisa > filters.maxPricePaisa
    ) {
      return false;
    }
    return true;
  });

  if (filters.sort === "price_asc") {
    return [...filtered].sort((a, b) => a.minPricePaisa - b.minPricePaisa);
  }
  if (filters.sort === "price_desc") {
    return [...filtered].sort((a, b) => b.minPricePaisa - a.minPricePaisa);
  }
  return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getHomePageData(): Promise<HomePageData> {
  const db = getDb();
  const now = new Date();
  const activeCategories = await fetchActiveCategories();
  const hrefMap = buildCategoryHrefMap(activeCategories);

  const productRows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      shortSummary: products.shortSummary,
      primaryCategoryId: products.primaryCategoryId,
      categoryName: categories.name,
      brandName: brands.name,
      mediaJson: products.mediaJson,
      createdAt: products.createdAt,
    })
    .from(products)
    .innerJoin(categories, eq(products.primaryCategoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(eq(products.status, "ACTIVE"), eq(categories.isActive, true)))
    .orderBy(desc(products.createdAt));

  const hydrated = await hydrateActiveProducts(productRows);
  const allCards = hydrated.map((row) => toProductCard(row, hrefMap, now));
  const cardsByCategoryId = new Map<string, StorefrontProductCard[]>();

  for (let i = 0; i < hydrated.length; i += 1) {
    const catId = hydrated[i].primaryCategoryId;
    const list = cardsByCategoryId.get(catId) ?? [];
    list.push(allCards[i]);
    cardsByCategoryId.set(catId, list);
  }

  const rootCategories = activeCategories.filter((c) => c.parentId === null);

  const topCategories = rootCategories.map((root) => {
    const descendantIds = getDescendantCategoryIds(root.id, activeCategories);
    const matchingCards = descendantIds.flatMap(
      (id) => cardsByCategoryId.get(id) ?? []
    );
    const children = activeCategories
      .filter((c) => c.parentId === root.id)
      .map((child) => ({
        id: child.id,
        name: child.name,
        href: hrefMap.get(child.id) ?? `/c/${root.slug}/${child.slug}`,
      }));

    return {
      id: root.id,
      name: root.name,
      slug: root.slug,
      href: hrefMap.get(root.id) ?? `/c/${root.slug}`,
      description: root.description,
      productCount: matchingCards.length,
      children,
    };
  });

  const spotlights: HomePageData["spotlights"] = [];
  for (const root of rootCategories) {
    const descendantIds = getDescendantCategoryIds(root.id, activeCategories);
    const matchingCards = descendantIds
      .flatMap((id) => cardsByCategoryId.get(id) ?? [])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4);

    if (matchingCards.length > 0) {
      spotlights.push({
        categoryId: root.id,
        categoryName: root.name,
        categoryDescription: root.description,
        categoryHref: hrefMap.get(root.id) ?? `/c/${root.slug}`,
        products: matchingCards,
      });
    }
    if (spotlights.length >= 2) {
      break;
    }
  }

  return {
    topCategories,
    newArrivals: allCards.slice(0, 8),
    spotlights,
  };
}

export async function getCategoryPageData(
  slugSegments: string[],
  filters: ParsedStorefrontFilters
): Promise<StorefrontCategoryPageData | null> {
  const db = getDb();
  const now = new Date();
  const activeCategories = await fetchActiveCategories();
  const target = resolveCategoryBySlugPath(slugSegments, activeCategories);

  if (!target) {
    return null;
  }

  const hrefMap = buildCategoryHrefMap(activeCategories);
  const breadcrumbs = buildCategoryBreadcrumbs(target.id, activeCategories);
  const descendantIds = getDescendantCategoryIds(target.id, activeCategories);

  const subcategories = activeCategories
    .filter((c) => c.parentId === target.id)
    .map((child) => ({
      id: child.id,
      name: child.name,
      slug: child.slug,
      href: hrefMap.get(child.id) ?? `/c/${child.slug}`,
    }));

  const [allCategoryAttrs, allAttrDefs, rawProducts] = await Promise.all([
    db
      .select({
        categoryId: categoryAttributes.categoryId,
        attributeId: categoryAttributes.attributeId,
        isRequired: categoryAttributes.isRequired,
        sortOrder: categoryAttributes.sortOrder,
      })
      .from(categoryAttributes),
    db
      .select({
        id: attributeDefinitions.id,
        code: attributeDefinitions.code,
        label: attributeDefinitions.label,
        dataType: attributeDefinitions.dataType,
        optionsJson: attributeDefinitions.optionsJson,
        isFilterable: attributeDefinitions.isFilterable,
        isVariantAxis: attributeDefinitions.isVariantAxis,
      })
      .from(attributeDefinitions),
    descendantIds.length > 0
      ? db
          .select({
            id: products.id,
            slug: products.slug,
            name: products.name,
            shortSummary: products.shortSummary,
            primaryCategoryId: products.primaryCategoryId,
            categoryName: categories.name,
            brandName: brands.name,
            mediaJson: products.mediaJson,
            createdAt: products.createdAt,
          })
          .from(products)
          .innerJoin(categories, eq(products.primaryCategoryId, categories.id))
          .leftJoin(brands, eq(products.brandId, brands.id))
          .where(
            and(
              eq(products.status, "ACTIVE"),
              inArray(products.primaryCategoryId, descendantIds)
            )
          )
          .orderBy(desc(products.createdAt))
      : Promise.resolve([]),
  ]);

  const hydrated = await hydrateActiveProducts(rawProducts);

  const effectiveAttrs = resolveEffectiveAttributes(
    target.id,
    activeCategories,
    allCategoryAttrs,
    allAttrDefs
  ).filter((eff) => eff.attribute.isFilterable);

  // Build facets from all active products in this category subtree
  const facets: StorefrontCategoryFacet[] = [];
  for (const { attribute } of effectiveAttrs) {
    if (
      attribute.dataType !== "select" &&
      attribute.dataType !== "multi_select" &&
      attribute.dataType !== "boolean"
    ) {
      continue;
    }

    const countsByVal = new Map<string, number>();
    for (const prod of hydrated) {
      if (attribute.isVariantAxis) {
        const distinctVariantValues = new Set(
          prod.variants
            .map((v) => v.optionValuesJson[attribute.code]?.trim())
            .filter((val): val is string => Boolean(val))
        );
        for (const val of distinctVariantValues) {
          countsByVal.set(val, (countsByVal.get(val) ?? 0) + 1);
        }
      } else {
        const values = prod.attributeValuesByAttrId.get(attribute.id) ?? [];
        for (const val of new Set(values)) {
          countsByVal.set(val, (countsByVal.get(val) ?? 0) + 1);
        }
      }
    }

    const options: StorefrontFacetOption[] =
      attribute.dataType === "boolean"
        ? [
            {
              value: "true",
              label: "Yes",
              count: countsByVal.get("true") ?? 0,
            },
          ].filter((opt) => opt.count > 0)
        : (attribute.optionsJson ?? [])
            .map((opt) => ({
              value: opt,
              label: opt,
              count: countsByVal.get(opt) ?? 0,
            }))
            .filter((opt) => opt.count > 0);

    if (options.length > 0) {
      facets.push({
        code: attribute.code,
        label: attribute.label,
        dataType: attribute.dataType,
        isVariantAxis: attribute.isVariantAxis,
        options,
      });
    }
  }

  // Filter hydrated products by selected attribute filters
  const attrDefByCode = new Map<string, AttributeDefinitionRecord>(
    effectiveAttrs.map((eff) => [eff.attribute.code, eff.attribute])
  );

  const attrFiltered = hydrated.filter((prod) => {
    for (const [code, selectedValues] of Object.entries(filters.attributes)) {
      if (selectedValues.length === 0) {
        continue;
      }
      const def = attrDefByCode.get(code);
      if (!def) {
        continue;
      }

      if (def.isVariantAxis) {
        const matchesVariant = prod.variants.some((v) => {
          const val = v.optionValuesJson[code];
          return val !== undefined && selectedValues.includes(val);
        });
        if (!matchesVariant) {
          return false;
        }
      } else {
        const productValues = prod.attributeValuesByAttrId.get(def.id) ?? [];
        const matchesAttr = selectedValues.some((sel) =>
          productValues.includes(sel)
        );
        if (!matchesAttr) {
          return false;
        }
      }
    }
    return true;
  });

  const cards = applyPriceStockAndSort(
    attrFiltered.map((row) => toProductCard(row, hrefMap, now)),
    filters
  );

  return {
    category: target,
    breadcrumbs,
    subcategories,
    facets,
    products: cards,
  };
}

export async function searchStorefrontProducts(
  filters: ParsedStorefrontFilters & { categorySlug?: string }
): Promise<StorefrontProductCard[]> {
  const db = getDb();
  const now = new Date();
  const activeCategories = await fetchActiveCategories();
  const hrefMap = buildCategoryHrefMap(activeCategories);

  const conditions = [
    eq(products.status, "ACTIVE"),
    eq(categories.isActive, true),
  ];

  if (filters.categorySlug) {
    const matchedCategory = activeCategories.find(
      (c) => c.slug === filters.categorySlug?.trim().toLowerCase()
    );
    if (!matchedCategory) {
      return [];
    }
    const descendantIds = getDescendantCategoryIds(
      matchedCategory.id,
      activeCategories
    );
    if (descendantIds.length === 0) {
      return [];
    }
    conditions.push(inArray(products.primaryCategoryId, descendantIds));
  }

  const queryText = filters.q?.trim();
  if (queryText && queryText.length > 0) {
    const likePattern = `%${queryText}%`;
    const skuMatchIds = await db
      .select({ productId: productVariants.productId })
      .from(productVariants)
      .where(ilike(productVariants.sku, likePattern));

    const skuMatchedProductIds = skuMatchIds.map((r) => r.productId);

    const searchOr = [
      sql`to_tsvector('english', coalesce(${products.name}, '') || ' ' || coalesce(${products.shortSummary}, '')) @@ plainto_tsquery('english', ${queryText})`,
      ilike(products.name, likePattern),
      ilike(products.shortSummary, likePattern),
      ilike(brands.name, likePattern),
      ilike(categories.name, likePattern),
    ];

    if (skuMatchedProductIds.length > 0) {
      searchOr.push(inArray(products.id, skuMatchedProductIds));
    }

    conditions.push(or(...searchOr)!);
  }

  const rawProducts = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      shortSummary: products.shortSummary,
      primaryCategoryId: products.primaryCategoryId,
      categoryName: categories.name,
      brandName: brands.name,
      mediaJson: products.mediaJson,
      createdAt: products.createdAt,
    })
    .from(products)
    .innerJoin(categories, eq(products.primaryCategoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(...conditions))
    .orderBy(desc(products.createdAt));

  const hydrated = await hydrateActiveProducts(rawProducts);
  const cards = hydrated.map((row) => toProductCard(row, hrefMap, now));

  return applyPriceStockAndSort(cards, filters);
}

export async function getProductDetailBySlug(
  slug: string
): Promise<StorefrontProductDetail | null> {
  const db = getDb();
  const now = new Date();
  const activeCategories = await fetchActiveCategories();
  const hrefMap = buildCategoryHrefMap(activeCategories);

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      shortSummary: products.shortSummary,
      primaryCategoryId: products.primaryCategoryId,
      brandName: brands.name,
      mediaJson: products.mediaJson,
      richSectionsJson: products.richSectionsJson,
    })
    .from(products)
    .innerJoin(categories, eq(products.primaryCategoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(
      and(
        eq(products.slug, slug.trim().toLowerCase()),
        eq(products.status, "ACTIVE"),
        eq(categories.isActive, true)
      )
    )
    .limit(1);

  const product = rows[0];
  if (!product) {
    return null;
  }

  const category = activeCategories.find(
    (c) => c.id === product.primaryCategoryId
  );
  if (!category) {
    return null;
  }

  const [variantRows, attrRows, allCategoryAttrs, allAttrDefs, relatedRaw] =
    await Promise.all([
      db
        .select({
          id: productVariants.id,
          sku: productVariants.sku,
          pricePaisa: productVariants.pricePaisa,
          compareAtPaisa: productVariants.compareAtPaisa,
          optionValuesJson: productVariants.optionValuesJson,
          stockQty: productVariants.stockQty,
          reservedQty: productVariants.reservedQty,
          batchNumber: productVariants.batchNumber,
          expiryDate: productVariants.expiryDate,
          isActive: productVariants.isActive,
        })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.productId, product.id),
            eq(productVariants.isActive, true)
          )
        )
        .orderBy(asc(productVariants.pricePaisa)),
      db
        .select({
          attributeId: productAttributeValues.attributeId,
          value: productAttributeValues.value,
        })
        .from(productAttributeValues)
        .where(eq(productAttributeValues.productId, product.id)),
      db
        .select({
          categoryId: categoryAttributes.categoryId,
          attributeId: categoryAttributes.attributeId,
          isRequired: categoryAttributes.isRequired,
          sortOrder: categoryAttributes.sortOrder,
        })
        .from(categoryAttributes),
      db
        .select({
          id: attributeDefinitions.id,
          code: attributeDefinitions.code,
          label: attributeDefinitions.label,
          dataType: attributeDefinitions.dataType,
          optionsJson: attributeDefinitions.optionsJson,
          isFilterable: attributeDefinitions.isFilterable,
          isVariantAxis: attributeDefinitions.isVariantAxis,
        })
        .from(attributeDefinitions),
      db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          shortSummary: products.shortSummary,
          primaryCategoryId: products.primaryCategoryId,
          categoryName: categories.name,
          brandName: brands.name,
          mediaJson: products.mediaJson,
          createdAt: products.createdAt,
        })
        .from(products)
        .innerJoin(categories, eq(products.primaryCategoryId, categories.id))
        .leftJoin(brands, eq(products.brandId, brands.id))
        .where(
          and(
            eq(products.status, "ACTIVE"),
            eq(products.primaryCategoryId, product.primaryCategoryId),
            sql`${products.id} <> ${product.id}`
          )
        )
        .orderBy(desc(products.createdAt))
        .limit(4),
    ]);

  const effectiveAttrs = resolveEffectiveAttributes(
    category.id,
    activeCategories,
    allCategoryAttrs,
    allAttrDefs
  );

  const variants: StorefrontProductVariant[] = variantRows.map((v) => ({
    id: v.id,
    sku: v.sku,
    pricePaisa: v.pricePaisa,
    compareAtPaisa: v.compareAtPaisa,
    optionValuesJson: v.optionValuesJson ?? {},
    availableQty: Math.max(0, v.stockQty - v.reservedQty),
    sellable: isVariantSellable(v, now),
    batchNumber: v.batchNumber,
    expiryDate: v.expiryDate,
  }));

  const variantAxes = effectiveAttrs
    .filter((eff) => eff.attribute.isVariantAxis)
    .map((eff) => {
      const options = Array.from(
        new Set(
          variants
            .map((v) => v.optionValuesJson[eff.attribute.code]?.trim())
            .filter((val): val is string => Boolean(val))
        )
      );
      return {
        code: eff.attribute.code,
        label: eff.attribute.label,
        options,
      };
    })
    .filter((axis) => axis.options.length > 0);

  const valuesByAttrId = new Map<string, string[]>();
  for (const row of attrRows) {
    const list = valuesByAttrId.get(row.attributeId) ?? [];
    list.push(row.value);
    valuesByAttrId.set(row.attributeId, list);
  }

  const specs = effectiveAttrs
    .filter((eff) => !eff.attribute.isVariantAxis)
    .map((eff) => {
      const rawValues = valuesByAttrId.get(eff.attribute.id) ?? [];
      const displayValues =
        eff.attribute.dataType === "boolean"
          ? rawValues.map((v) => (v === "true" ? "Yes" : "No"))
          : rawValues;
      return {
        code: eff.attribute.code,
        label: eff.attribute.label,
        values: displayValues,
      };
    })
    .filter((spec) => spec.values.length > 0);

  const hydratedRelated = await hydrateActiveProducts(relatedRaw);
  const relatedProducts = hydratedRelated.map((row) =>
    toProductCard(row, hrefMap, now)
  );

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    shortSummary: product.shortSummary,
    brandName: product.brandName,
    category,
    breadcrumbs: buildCategoryBreadcrumbs(category.id, activeCategories),
    media: product.mediaJson,
    richSections: product.richSectionsJson,
    variants,
    variantAxes,
    specs,
    relatedProducts,
  };
}
