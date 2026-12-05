import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ActiveFilterChips,
  CategoryFilterSidebar,
  SortSelect,
} from "@/features/storefront/components/category-filter-sidebar";
import { ProductCard } from "@/features/storefront/components/product-card";
import { parseStorefrontFilters } from "@/features/storefront/services/filter-logic";
import { getCategoryPageData } from "@/features/storefront/services/storefront-service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryPageData(
    slug,
    parseStorefrontFilters({})
  );
  if (!data) {
    return { title: "Category Not Found" };
  }
  return {
    title: data.category.name,
    description:
      data.category.description ??
      `Shop authentic ${data.category.name} products with delivery across Bangladesh.`,
  };
}

export default async function StorefrontCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, rawSearch] = await Promise.all([params, searchParams]);
  const filters = parseStorefrontFilters(rawSearch);
  const data = await getCategoryPageData(slug, filters);

  if (!data) {
    notFound();
  }

  const basePath = `/c/${slug.join("/")}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"
      >
        <Link href="/" className="hover:text-[#7c2d4a]">
          Home
        </Link>
        {data.breadcrumbs.map((crumb, idx) => {
          const isLast = idx === data.breadcrumbs.length - 1;
          return (
            <span key={crumb.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
              {isLast ? (
                <span className="font-medium text-zinc-800">{crumb.name}</span>
              ) : (
                <Link href={crumb.href} className="hover:text-[#7c2d4a]">
                  {crumb.name}
                </Link>
              )}
            </span>
          );
        })}
      </nav>

      {/* Category Header */}
      <div className="border-b border-stone-200 pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900 text-balance">
          {data.category.name}
        </h1>
        {data.category.description ? (
          <p className="mt-2 max-w-[65ch] text-sm text-zinc-600 text-pretty">
            {data.category.description}
          </p>
        ) : null}

        {data.subcategories.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {data.subcategories.map((sub) => (
              <Link
                key={sub.id}
                href={sub.href}
                className="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 hover:border-[#7c2d4a] hover:text-[#7c2d4a] transition-colors"
              >
                {sub.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {/* Main Filter + Grid Layout */}
      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        <CategoryFilterSidebar
          basePath={basePath}
          filters={filters}
          facets={data.facets}
        />

        <div className="flex-1 min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-zinc-600 tabular-nums">
              Showing {data.products.length} product
              {data.products.length === 1 ? "" : "s"}
            </p>
            <SortSelect basePath={basePath} filters={filters} />
          </div>

          <ActiveFilterChips
            basePath={basePath}
            filters={filters}
            facets={data.facets}
          />

          {data.products.length === 0 ? (
            <EmptyState
              title="No matching products"
              description="Try removing one or more filters or explore another category."
              action={
                <Link
                  href={basePath}
                  className="inline-flex items-center rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b]"
                >
                  Clear all filters
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {data.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
