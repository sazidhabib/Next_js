import {
  ArrowRight,
  CalendarCheck,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductCard } from "@/features/storefront/components/product-card";
import { getHomePageData } from "@/features/storefront/services/storefront-service";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const { topCategories, newArrivals, spotlights } = await getHomePageData();

  return (
    <div>
      {/* Committed Split Hero Section */}
      <section className="bg-[#7c2d4a] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-[-0.02em] sm:text-5xl text-balance">
                Authentic beauty and daily wellness, delivered across Bangladesh.
              </h1>
              <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-rose-100 sm:text-base text-pretty">
                Explore batch-verified skincare, everyday makeup, and women&apos;s multivitamins — curated with ingredient clarity and Cash on Delivery nationwide.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                {topCategories.slice(0, 2).map((cat, idx) => (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    className={
                      idx === 0
                        ? "inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#7c2d4a] hover:bg-rose-50 transition-colors"
                        : "inline-flex items-center gap-2 rounded-lg border border-rose-300/60 bg-transparent px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                    }
                  >
                    Shop {cat.name}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ))}
                {topCategories.length === 0 ? (
                  <Link
                    href="/search"
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#7c2d4a] hover:bg-rose-50 transition-colors"
                  >
                    Browse Catalog
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : null}
              </div>

              <form
                action="/search"
                method="GET"
                className="mt-7 flex max-w-md items-center gap-2"
              >
                <label htmlFor="hero-search" className="sr-only">
                  Search catalog
                </label>
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    id="hero-search"
                    name="q"
                    type="search"
                    placeholder="Search Vitamin C serum, biotin, skincare..."
                    className="w-full rounded-lg bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-rose-300/30 bg-rose-950/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/demo/hero-collection.jpg"
                  alt="Curated collection of Glossory skincare serums, lip tint, and women's multivitamins"
                  className="aspect-[5/4] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Trust Strip */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-stone-200 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 py-4 sm:pr-6">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="text-xs font-semibold text-zinc-900">
                100% Authentic Sourced
              </p>
              <p className="text-xs text-zinc-600">
                Direct brand & verified distributor stock
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 py-4 sm:px-6">
            <CalendarCheck className="h-5 w-5 shrink-0 text-[#7c2d4a]" />
            <div>
              <p className="text-xs font-semibold text-zinc-900">
                Expiry-Verified Batches
              </p>
              <p className="text-xs text-zinc-600">
                Clear shelf-life tracking on every bottle
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 py-4 sm:pl-6">
            <Truck className="h-5 w-5 shrink-0 text-[#7c2d4a]" />
            <div>
              <p className="text-xs font-semibold text-zinc-900">
                Cash on Delivery & Digital Pay
              </p>
              <p className="text-xs text-zinc-600">
                Inside Dhaka 1–2d · Nationwide 2–4d
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {/* Dynamic Category Showcase */}
        {topCategories.length > 0 ? (
          <section>
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
                  Shop by Category
                </h2>
                <p className="mt-1 text-sm text-zinc-600">
                  Tailored beauty, daily vitamins, and expanding lifestyle essentials
                </p>
              </div>
              <Link
                href="/search"
                className="text-xs font-medium text-[#7c2d4a] hover:underline shrink-0"
              >
                View all products
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 transition-colors hover:border-stone-300"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <Link
                        href={cat.href}
                        className="font-display text-xl font-semibold text-zinc-900 hover:text-[#7c2d4a]"
                      >
                        {cat.name}
                      </Link>
                      <span className="text-xs tabular-nums text-zinc-500">
                        {cat.productCount} item
                        {cat.productCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    {cat.description ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                        {cat.description}
                      </p>
                    ) : null}

                    {cat.children.length > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {cat.children.map((child) => (
                          <Link
                            key={child.id}
                            href={child.href}
                            className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-zinc-700 hover:border-[#7c2d4a] hover:text-[#7c2d4a] transition-colors"
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5 pt-3 border-t border-stone-100">
                    <Link
                      href={cat.href}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7c2d4a] hover:underline"
                    >
                      Explore {cat.name}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* New Arrivals */}
        <section>
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
              New Arrivals
            </h2>
            <Link
              href="/search"
              className="text-xs font-medium text-[#7c2d4a] hover:underline shrink-0"
            >
              Shop all
            </Link>
          </div>

          {newArrivals.length === 0 ? (
            <EmptyState
              title="Storefront catalog is ready"
              description="Publish active products in the Admin Panel to showcase beauty and multivitamin essentials here."
              action={
                <Link
                  href="/admin/products/new"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b]"
                >
                  Open Admin Studio
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Dynamic Category Spotlights */}
        {spotlights.map((spotlight) => (
          <section
            key={spotlight.categoryId}
            className="border-t border-stone-200 pt-10"
          >
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
                  {spotlight.categoryName}
                </h2>
                {spotlight.categoryDescription ? (
                  <p className="mt-1 text-sm text-zinc-600">
                    {spotlight.categoryDescription}
                  </p>
                ) : null}
              </div>
              <Link
                href={spotlight.categoryHref}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7c2d4a] hover:underline shrink-0"
              >
                Explore all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {spotlight.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
