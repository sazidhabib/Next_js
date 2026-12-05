"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildFilterUrl,
  type ParsedStorefrontFilters,
  type StorefrontSort,
} from "@/features/storefront/services/filter-logic";
import type { StorefrontCategoryFacet } from "@/features/storefront/services/storefront-service";

export function SortSelect({
  basePath,
  filters,
}: {
  basePath: string;
  filters: ParsedStorefrontFilters;
}) {
  const router = useRouter();

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="catalog-sort"
        className="text-xs font-medium text-zinc-600 whitespace-nowrap"
      >
        Sort by
      </label>
      <select
        id="catalog-sort"
        value={filters.sort}
        onChange={(e) => {
          const nextSort = e.target.value as StorefrontSort;
          router.push(buildFilterUrl(basePath, filters, { sort: nextSort }));
        }}
        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-[#7c2d4a] focus:outline-none focus:ring-2 focus:ring-[#7c2d4a]/25"
      >
        <option value="newest">Newest Arrivals</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
      </select>
    </div>
  );
}

export function ActiveFilterChips({
  basePath,
  filters,
  facets,
}: {
  basePath: string;
  filters: ParsedStorefrontFilters;
  facets: StorefrontCategoryFacet[];
}) {
  const router = useRouter();
  const facetLabelMap = new Map(facets.map((f) => [f.code, f.label]));

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

  if (filters.inStock) {
    chips.push({
      key: "inStock",
      label: "In stock only",
      onRemove: () =>
        router.push(buildFilterUrl(basePath, filters, { inStock: false })),
    });
  }

  if (filters.minPricePaisa !== undefined) {
    chips.push({
      key: "minPrice",
      label: `Min ৳${Math.round(filters.minPricePaisa / 100)}`,
      onRemove: () =>
        router.push(
          buildFilterUrl(basePath, filters, { minPricePaisa: undefined })
        ),
    });
  }

  if (filters.maxPricePaisa !== undefined) {
    chips.push({
      key: "maxPrice",
      label: `Max ৳${Math.round(filters.maxPricePaisa / 100)}`,
      onRemove: () =>
        router.push(
          buildFilterUrl(basePath, filters, { maxPricePaisa: undefined })
        ),
    });
  }

  for (const [code, values] of Object.entries(filters.attributes)) {
    const label = facetLabelMap.get(code) ?? code;
    for (const val of values) {
      chips.push({
        key: `${code}:${val}`,
        label: `${label}: ${val === "true" ? "Yes" : val}`,
        onRemove: () => {
          const nextAttrs = { ...filters.attributes };
          const remaining = (nextAttrs[code] ?? []).filter((v) => v !== val);
          if (remaining.length > 0) {
            nextAttrs[code] = remaining;
          } else {
            delete nextAttrs[code];
          }
          router.push(
            buildFilterUrl(basePath, filters, { attributes: nextAttrs })
          );
        },
      });
    }
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:border-stone-400 cursor-pointer"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3 text-zinc-500" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => router.push(basePath)}
        className="text-xs font-medium text-[#7c2d4a] hover:underline cursor-pointer"
      >
        Clear all
      </button>
    </div>
  );
}

export function CategoryFilterSidebar({
  basePath,
  filters,
  facets,
}: {
  basePath: string;
  filters: ParsedStorefrontFilters;
  facets: StorefrontCategoryFacet[];
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [minBdt, setMinBdt] = useState(
    filters.minPricePaisa !== undefined
      ? String(Math.round(filters.minPricePaisa / 100))
      : ""
  );
  const [maxBdt, setMaxBdt] = useState(
    filters.maxPricePaisa !== undefined
      ? String(Math.round(filters.maxPricePaisa / 100))
      : ""
  );

  function toggleAttributeOption(code: string, value: string) {
    const current = filters.attributes[code] ?? [];
    const exists = current.includes(value);
    const nextValues = exists
      ? current.filter((v) => v !== value)
      : [...current, value];

    const nextAttrs = { ...filters.attributes };
    if (nextValues.length > 0) {
      nextAttrs[code] = nextValues;
    } else {
      delete nextAttrs[code];
    }

    router.push(buildFilterUrl(basePath, filters, { attributes: nextAttrs }));
    setMobileOpen(false);
  }

  function handlePriceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedMin = minBdt.trim() ? Number(minBdt.trim()) : undefined;
    const parsedMax = maxBdt.trim() ? Number(maxBdt.trim()) : undefined;

    router.push(
      buildFilterUrl(basePath, filters, {
        minPricePaisa:
          parsedMin !== undefined && Number.isFinite(parsedMin) && parsedMin >= 0
            ? Math.round(parsedMin * 100)
            : undefined,
        maxPricePaisa:
          parsedMax !== undefined && Number.isFinite(parsedMax) && parsedMax >= 0
            ? Math.round(parsedMax * 100)
            : undefined,
      })
    );
    setMobileOpen(false);
  }

  function renderFilterBody() {
    return (
      <div className="space-y-6">
        {/* Availability */}
        <div className="border-b border-stone-200 pb-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
            Availability
          </h3>
          <label className="mt-3 flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.inStock}
              onChange={(e) => {
                router.push(
                  buildFilterUrl(basePath, filters, {
                    inStock: e.target.checked,
                  })
                );
                setMobileOpen(false);
              }}
              className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
            />
            In stock only
          </label>
        </div>

        {/* Price Range */}
        <div className="border-b border-stone-200 pb-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
            Price Range (BDT ৳)
          </h3>
          <form onSubmit={handlePriceSubmit} className="mt-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="filter-min-bdt" className="sr-only">
                  Minimum BDT
                </label>
                <input
                  id="filter-min-bdt"
                  type="number"
                  min="0"
                  value={minBdt}
                  onChange={(e) => setMinBdt(e.target.value)}
                  placeholder="Min ৳"
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-[#7c2d4a] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="filter-max-bdt" className="sr-only">
                  Maximum BDT
                </label>
                <input
                  id="filter-max-bdt"
                  type="number"
                  min="0"
                  value={maxBdt}
                  onChange={(e) => setMaxBdt(e.target.value)}
                  placeholder="Max ৳"
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-[#7c2d4a] focus:outline-none"
                />
              </div>
            </div>
            <Button type="submit" variant="secondary" size="sm" className="w-full">
              Apply Price
            </Button>
          </form>
        </div>

        {/* Dynamic Category Attribute Facets */}
        {facets.map((facet) => {
          const selected = filters.attributes[facet.code] ?? [];
          return (
            <div key={facet.code} className="border-b border-stone-200 pb-5 last:border-b-0">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                {facet.label}
              </h3>
              <div className="mt-3 space-y-2">
                {facet.options.map((opt) => {
                  const checked = selected.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className="flex items-center justify-between gap-2 text-sm text-zinc-700 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleAttributeOption(facet.code, opt.value)
                          }
                          className="h-4 w-4 shrink-0 rounded border-stone-300 accent-[#7c2d4a]"
                        />
                        <span className="truncate">{opt.label}</span>
                      </span>
                      <span className="text-xs tabular-nums text-zinc-500">
                        {opt.count}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {/* Mobile Trigger */}
      <div className="lg:hidden">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setMobileOpen(true)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
        </Button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 shrink-0">
        <div className="sticky top-24 rounded-xl border border-stone-200 bg-white p-5">
          {renderFilterBody()}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-white border-r border-stone-200">
            <div className="flex h-14 items-center justify-between border-b border-stone-200 px-4">
              <span className="text-sm font-semibold text-zinc-900">
                Filter Products
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {renderFilterBody()}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
