import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ActiveFilterChips,
  CategoryFilterSidebar,
  SortSelect,
} from "@/features/storefront/components/category-filter-sidebar";
import { ProductCard } from "@/features/storefront/components/product-card";
import {
  buildFilterUrl,
  parseStorefrontFilters,
} from "@/features/storefront/services/filter-logic";
import {
  getStorefrontNavigation,
  searchStorefrontProducts,
} from "@/features/storefront/services/storefront-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Catalog",
  description:
    "Search women's beauty products, skincare, multivitamins, and daily wellness essentials.",
};

export default async function StorefrontSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawSearch = await searchParams;
  const filters = parseStorefrontFilters(rawSearch);
  const categorySlug = filters.category;

  const [products, navCategories] = await Promise.all([
    searchStorefrontProducts({ ...filters, categorySlug }),
    getStorefrontNavigation(),
  ]);

  const basePath = "/search";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-stone-200 pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
          {filters.q ? `Results for “${filters.q}”` : "All Products"}
        </h1>

        <form
          action="/search"
          method="GET"
          className="mt-4 flex max-w-lg items-center gap-2"
        >
          {categorySlug ? (
            <input type="hidden" name="category" value={categorySlug} />
          ) : null}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              name="q"
              type="search"
              defaultValue={filters.q ?? ""}
              placeholder="Search products, brands, or SKUs..."
              className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#7c2d4a] focus:outline-none focus:ring-2 focus:ring-[#7c2d4a]/25"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#7c2d4a] px-4 py-2 text-sm font-medium text-white hover:bg-[#65223b] transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        {navCategories.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={buildFilterUrl(basePath, filters, { category: undefined })}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                !categorySlug
                  ? "border-[#7c2d4a] bg-rose-50 text-[#7c2d4a]"
                  : "border-stone-300 bg-white text-zinc-700 hover:border-stone-400"
              }`}
            >
              All Categories
            </Link>
            {navCategories.map((cat) => (
              <Link
                key={cat.id}
                href={buildFilterUrl(basePath, filters, {
                  category: cat.slug,
                })}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  categorySlug === cat.slug
                    ? "border-[#7c2d4a] bg-rose-50 text-[#7c2d4a]"
                    : "border-stone-300 bg-white text-zinc-700 hover:border-stone-400"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        <CategoryFilterSidebar
          basePath={basePath}
          filters={filters}
          facets={[]}
        />

        <div className="flex-1 min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-zinc-600 tabular-nums">
              {products.length} product{products.length === 1 ? "" : "s"} found
            </p>
            <SortSelect basePath={basePath} filters={filters} />
          </div>

          <ActiveFilterChips
            basePath={basePath}
            filters={filters}
            facets={[]}
          />

          {products.length === 0 ? (
            <EmptyState
              title="No products matched your search"
              description="Try another keyword, remove price filters, or browse all categories."
              action={
                <Link
                  href="/search"
                  className="inline-flex items-center rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b]"
                >
                  Reset Search
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
