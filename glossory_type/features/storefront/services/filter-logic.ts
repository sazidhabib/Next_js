import type { CategoryRecord } from "@/features/catalog/services/category-logic";
import { isVariantSellable } from "@/lib/format";

export type StorefrontSort = "newest" | "price_asc" | "price_desc";

export interface ParsedStorefrontFilters {
  q?: string;
  category?: string;
  sort: StorefrontSort;
  inStock: boolean;
  minPricePaisa?: number;
  maxPricePaisa?: number;
  attributes: Record<string, string[]>;
}

export interface CategoryBreadcrumb {
  id: string;
  name: string;
  slug: string;
  href: string;
}

export interface VariantSummaryInput {
  pricePaisa: number;
  compareAtPaisa: number | null;
  stockQty: number;
  reservedQty: number;
  expiryDate: string | Date | null;
  isActive: boolean;
}

export interface ProductCardSummary {
  minPricePaisa: number;
  maxPricePaisa: number;
  compareAtPaisa: number | null;
  discountPercent: number | null;
  inStock: boolean;
  variantCount: number;
}

/**
 * Returns `[rootCategoryId, ...activeDescendantIds]` while guarding against
 * inactive subtrees and accidental cycles.
 */
export function getDescendantCategoryIds(
  rootCategoryId: string,
  allCategories: CategoryRecord[]
): string[] {
  const byId = new Map(allCategories.map((c) => [c.id, c]));
  const root = byId.get(rootCategoryId);
  if (!root || !root.isActive) {
    return [];
  }

  const childrenByParent = new Map<string, CategoryRecord[]>();
  for (const cat of allCategories) {
    if (!cat.isActive || !cat.parentId) {
      continue;
    }
    const list = childrenByParent.get(cat.parentId) ?? [];
    list.push(cat);
    childrenByParent.set(cat.parentId, list);
  }

  const result: string[] = [];
  const visited = new Set<string>();
  const queue: string[] = [root.id];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (visited.has(currentId)) {
      continue;
    }
    visited.add(currentId);
    result.push(currentId);

    for (const child of childrenByParent.get(currentId) ?? []) {
      if (!visited.has(child.id)) {
        queue.push(child.id);
      }
    }
  }

  return result;
}

/**
 * Matches a nested URL slug array (`["beauty", "skincare"]`) against active categories.
 */
export function resolveCategoryBySlugPath(
  slugSegments: string[],
  allCategories: CategoryRecord[]
): CategoryRecord | null {
  if (slugSegments.length === 0) {
    return null;
  }

  let expectedParentId: string | null = null;
  let matched: CategoryRecord | null = null;

  for (const rawSegment of slugSegments) {
    const segment = rawSegment.trim().toLowerCase();
    const candidate = allCategories.find(
      (cat) =>
        cat.isActive &&
        cat.slug === segment &&
        cat.parentId === expectedParentId
    );

    if (!candidate) {
      return null;
    }

    matched = candidate;
    expectedParentId = candidate.id;
  }

  return matched;
}

/**
 * Builds ordered breadcrumbs from top-level root category down to `categoryId`.
 */
export function buildCategoryBreadcrumbs(
  categoryId: string,
  allCategories: CategoryRecord[]
): CategoryBreadcrumb[] {
  const byId = new Map(allCategories.map((c) => [c.id, c]));
  const chain: CategoryRecord[] = [];
  const visited = new Set<string>();

  let current = byId.get(categoryId);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  const slugParts: string[] = [];
  return chain.map((cat) => {
    slugParts.push(cat.slug);
    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      href: `/c/${slugParts.join("/")}`,
    };
  });
}

function firstParam(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseNonNegativeBdtToPaisa(raw: string | undefined): number | undefined {
  if (!raw || raw.trim().length === 0) {
    return undefined;
  }
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num < 0) {
    return undefined;
  }
  return Math.round(num * 100);
}

/**
 * Parses URL searchParams into normalized storefront filter state.
 */
export function parseStorefrontFilters(
  searchParams: Record<string, string | string[] | undefined>
): ParsedStorefrontFilters {
  const rawQ = firstParam(searchParams.q)?.trim();
  const rawCategory = firstParam(searchParams.category)?.trim().toLowerCase();
  const rawSort = firstParam(searchParams.sort);
  const rawInStock = firstParam(searchParams.inStock);
  const minPricePaisa = parseNonNegativeBdtToPaisa(
    firstParam(searchParams.minPrice)
  );
  const maxPricePaisa = parseNonNegativeBdtToPaisa(
    firstParam(searchParams.maxPrice)
  );

  const sort: StorefrontSort =
    rawSort === "price_asc" || rawSort === "price_desc" ? rawSort : "newest";

  const inStock = rawInStock === "1" || rawInStock === "true";

  const attributes: Record<string, string[]> = {};
  for (const [key, rawValue] of Object.entries(searchParams)) {
    if (!key.startsWith("attr_") || rawValue === undefined) {
      continue;
    }
    const attrCode = key.slice("attr_".length).trim();
    if (!attrCode) {
      continue;
    }
    const rawList = Array.isArray(rawValue) ? rawValue : [rawValue];
    const cleaned = Array.from(
      new Set(rawList.map((v) => v.trim()).filter((v) => v.length > 0))
    );
    if (cleaned.length > 0) {
      attributes[attrCode] = cleaned;
    }
  }

  return {
    q: rawQ && rawQ.length > 0 ? rawQ : undefined,
    category: rawCategory && rawCategory.length > 0 ? rawCategory : undefined,
    sort,
    inStock,
    minPricePaisa,
    maxPricePaisa,
    attributes,
  };
}

/**
 * Builds a canonical bookmarkable URL with updated storefront filters.
 */
export function buildFilterUrl(
  basePath: string,
  current: ParsedStorefrontFilters,
  patch: Partial<ParsedStorefrontFilters>
): string {
  const merged: ParsedStorefrontFilters = {
    q: patch.q !== undefined ? patch.q : current.q,
    category: patch.category !== undefined ? patch.category : current.category,
    sort: patch.sort !== undefined ? patch.sort : current.sort,
    inStock: patch.inStock !== undefined ? patch.inStock : current.inStock,
    minPricePaisa:
      patch.minPricePaisa !== undefined
        ? patch.minPricePaisa
        : current.minPricePaisa,
    maxPricePaisa:
      patch.maxPricePaisa !== undefined
        ? patch.maxPricePaisa
        : current.maxPricePaisa,
    attributes:
      patch.attributes !== undefined ? patch.attributes : current.attributes,
  };

  const params = new URLSearchParams();
  if (merged.q) {
    params.set("q", merged.q);
  }
  if (merged.category) {
    params.set("category", merged.category);
  }
  if (merged.sort !== "newest") {
    params.set("sort", merged.sort);
  }
  if (merged.inStock) {
    params.set("inStock", "1");
  }
  if (merged.minPricePaisa !== undefined) {
    params.set("minPrice", String(Math.round(merged.minPricePaisa / 100)));
  }
  if (merged.maxPricePaisa !== undefined) {
    params.set("maxPrice", String(Math.round(merged.maxPricePaisa / 100)));
  }

  for (const code of Object.keys(merged.attributes).sort()) {
    for (const value of merged.attributes[code]) {
      params.append(`attr_${code}`, value);
    }
  }

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Computes product card pricing and stock summary across active variants,
 * automatically excluding expired or depleted batches from sellability.
 */
export function computeProductCardSummary(
  variants: VariantSummaryInput[],
  now: Date = new Date()
): ProductCardSummary {
  const activeVariants = variants.filter((v) => v.isActive);
  if (activeVariants.length === 0) {
    return {
      minPricePaisa: 0,
      maxPricePaisa: 0,
      compareAtPaisa: null,
      discountPercent: null,
      inStock: false,
      variantCount: 0,
    };
  }

  const sellableVariants = activeVariants.filter((v) =>
    isVariantSellable(v, now)
  );
  const inStock = sellableVariants.length > 0;
  const pricePool = sellableVariants.length > 0 ? sellableVariants : activeVariants;

  const sortedByPrice = [...pricePool].sort(
    (a, b) => a.pricePaisa - b.pricePaisa
  );
  const lowest = sortedByPrice[0];
  const highest = sortedByPrice[sortedByPrice.length - 1];

  const compareAtPaisa =
    lowest.compareAtPaisa !== null && lowest.compareAtPaisa > lowest.pricePaisa
      ? lowest.compareAtPaisa
      : null;

  const discountPercent =
    compareAtPaisa !== null
      ? Math.round(
          ((compareAtPaisa - lowest.pricePaisa) / compareAtPaisa) * 100
        )
      : null;

  return {
    minPricePaisa: lowest.pricePaisa,
    maxPricePaisa: highest.pricePaisa,
    compareAtPaisa,
    discountPercent: discountPercent && discountPercent > 0 ? discountPercent : null,
    inStock,
    variantCount: activeVariants.length,
  };
}
