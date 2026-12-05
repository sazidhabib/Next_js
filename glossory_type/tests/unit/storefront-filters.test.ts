import { describe, expect, it } from "vitest";
import type { CategoryRecord } from "@/features/catalog/services/category-logic";
import {
  buildCategoryBreadcrumbs,
  buildFilterUrl,
  computeProductCardSummary,
  getDescendantCategoryIds,
  parseStorefrontFilters,
  resolveCategoryBySlugPath,
} from "@/features/storefront/services/filter-logic";

const categoriesFixture: CategoryRecord[] = [
  {
    id: "cat-beauty",
    parentId: null,
    slug: "beauty",
    name: "Women's Beauty",
    description: null,
    bannerImage: null,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "cat-skincare",
    parentId: "cat-beauty",
    slug: "skincare",
    name: "Skincare",
    description: null,
    bannerImage: null,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "cat-serums",
    parentId: "cat-skincare",
    slug: "serums",
    name: "Serums",
    description: null,
    bannerImage: null,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "cat-hidden",
    parentId: "cat-beauty",
    slug: "hidden-sub",
    name: "Hidden",
    description: null,
    bannerImage: null,
    sortOrder: 2,
    isActive: false,
  },
];

describe("getDescendantCategoryIds", () => {
  it("returns active category subtree and skips inactive branches", () => {
    expect(getDescendantCategoryIds("cat-beauty", categoriesFixture)).toEqual([
      "cat-beauty",
      "cat-skincare",
      "cat-serums",
    ]);
    expect(getDescendantCategoryIds("cat-hidden", categoriesFixture)).toEqual(
      []
    );
  });
});

describe("resolveCategoryBySlugPath & buildCategoryBreadcrumbs", () => {
  it("resolves nested active category paths and rejects broken parent chains", () => {
    const resolved = resolveCategoryBySlugPath(
      ["beauty", "skincare", "serums"],
      categoriesFixture
    );
    expect(resolved?.id).toBe("cat-serums");

    // Child slug cannot be resolved at root without its parent
    expect(
      resolveCategoryBySlugPath(["skincare"], categoriesFixture)
    ).toBeNull();

    // Inactive categories cannot be resolved
    expect(
      resolveCategoryBySlugPath(["beauty", "hidden-sub"], categoriesFixture)
    ).toBeNull();
  });

  it("builds cumulative /c/... breadcrumb URLs", () => {
    const crumbs = buildCategoryBreadcrumbs("cat-serums", categoriesFixture);
    expect(crumbs).toEqual([
      { id: "cat-beauty", name: "Women's Beauty", slug: "beauty", href: "/c/beauty" },
      { id: "cat-skincare", name: "Skincare", slug: "skincare", href: "/c/beauty/skincare" },
      { id: "cat-serums", name: "Serums", slug: "serums", href: "/c/beauty/skincare/serums" },
    ]);
  });
});

describe("parseStorefrontFilters & buildFilterUrl", () => {
  it("parses sort, inStock, BDT prices, and multi-value attr_* params", () => {
    const parsed = parseStorefrontFilters({
      q: " vitamin c ",
      sort: "price_asc",
      inStock: "1",
      minPrice: "500",
      maxPrice: "2000",
      attr_skin_type: ["Dry", "Sensitive"],
      attr_paraben_free: "true",
    });

    expect(parsed).toEqual({
      q: "vitamin c",
      category: undefined,
      sort: "price_asc",
      inStock: true,
      minPricePaisa: 50000,
      maxPricePaisa: 200000,
      attributes: {
        skin_type: ["Dry", "Sensitive"],
        paraben_free: ["true"],
      },
    });

    const url = buildFilterUrl("/c/beauty", parsed, { sort: "price_desc" });
    expect(url).toBe(
      "/c/beauty?q=vitamin+c&sort=price_desc&inStock=1&minPrice=500&maxPrice=2000&attr_paraben_free=true&attr_skin_type=Dry&attr_skin_type=Sensitive"
    );
  });
});

describe("computeProductCardSummary", () => {
  const fixedNow = new Date("2026-12-05T12:00:00.000Z");

  it("computes min/max price, discount %, and excludes expired variants from sellability", () => {
    const summary = computeProductCardSummary(
      [
        {
          pricePaisa: 95000,
          compareAtPaisa: 110000,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: "2026-12-01", // expired
          isActive: true,
        },
        {
          pricePaisa: 115000,
          compareAtPaisa: 135000,
          stockQty: 5,
          reservedQty: 1,
          expiryDate: "2028-08-31", // valid
          isActive: true,
        },
        {
          pricePaisa: 165000,
          compareAtPaisa: null,
          stockQty: 4,
          reservedQty: 0,
          expiryDate: "2028-08-31", // valid
          isActive: true,
        },
      ],
      fixedNow
    );

    expect(summary).toEqual({
      minPricePaisa: 115000,
      maxPricePaisa: 165000,
      compareAtPaisa: 135000,
      discountPercent: 15,
      inStock: true,
      variantCount: 3,
    });
  });

  it("marks product out of stock if all active variants are expired or depleted", () => {
    const summary = computeProductCardSummary(
      [
        {
          pricePaisa: 95000,
          compareAtPaisa: null,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: "2026-12-05", // expires today -> not sellable
          isActive: true,
        },
      ],
      fixedNow
    );

    expect(summary.inStock).toBe(false);
    expect(summary.minPricePaisa).toBe(95000);
  });
});
