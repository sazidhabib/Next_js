"use client";

import {
  ChevronDown,
  Menu,
  Minus,
  PackageSearch,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { useCart } from "@/features/cart/components/cart-provider";
import type { StorefrontNavCategory } from "@/features/storefront/services/storefront-service";
import { formatBdt } from "@/lib/format";
import { HeaderSearch } from "./header-search";

export function StorefrontShell({
  categories,
  isSignedIn,
  children,
}: {
  categories: StorefrontNavCategory[];
  isSignedIn: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    cart,
    drawerOpen,
    openDrawer,
    closeDrawer,
    updateQty,
    removeItem,
    busyVariantId,
    error: cartError,
  } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-[#18181b]">
      {/* Announcement Strip */}
      <div className="bg-[#7c2d4a] px-4 py-2 text-center text-xs font-medium text-white">
        100% Authentic Beauty & Wellness · Cash on Delivery Across Bangladesh · Free Dhaka Delivery over ৳1,500
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-zinc-700 hover:bg-stone-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/"
              className="font-display text-2xl font-semibold tracking-tight text-zinc-900"
            >
              Glossory
            </Link>
          </div>

          {/* Desktop Category Nav */}
          <nav
            aria-label="Store categories"
            className="hidden lg:flex items-center gap-6"
          >
            {categories.map((cat) => {
              const isActive = pathname.startsWith(cat.href);
              return (
                <div key={cat.id} className="group relative py-4">
                  <Link
                    href={cat.href}
                    className={`inline-flex items-center gap-1 text-sm font-medium transition-colors ${
                      isActive
                        ? "text-[#7c2d4a]"
                        : "text-zinc-700 hover:text-[#7c2d4a]"
                    }`}
                  >
                    {cat.name}
                    {cat.children.length > 0 ? (
                      <ChevronDown className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:rotate-180" />
                    ) : null}
                  </Link>

                  {cat.children.length > 0 ? (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-150 absolute left-0 top-full z-40 w-56 rounded-xl border border-stone-200 bg-white p-2 shadow-sm">
                      <Link
                        href={cat.href}
                        className="block rounded-lg px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-stone-50"
                      >
                        All {cat.name}
                      </Link>
                      <div className="my-1 border-t border-stone-100" />
                      {cat.children.map((child) => (
                        <Link
                          key={child.id}
                          href={child.href}
                          className="block rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-stone-50 hover:text-[#7c2d4a]"
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
            <Link
              href="/search"
              className={`text-sm font-medium transition-colors ${
                pathname === "/search"
                  ? "text-[#7c2d4a]"
                  : "text-zinc-700 hover:text-[#7c2d4a]"
              }`}
            >
              Shop All
            </Link>
          </nav>

          {/* Desktop Search + Actions */}
          <div className="flex items-center gap-2">
            <HeaderSearch className="hidden md:block w-56 lg:w-64" />
            <Link
              href="/search"
              aria-label="Search catalog"
              className="rounded-lg p-2 text-zinc-700 hover:bg-stone-100 md:hidden"
            >
              <Search className="h-5 w-5" />
            </Link>
            <Link
              href="/track"
              title="Track Order"
              aria-label="Track Order"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-stone-300 hover:bg-stone-50"
            >
              <PackageSearch className="h-3.5 w-3.5 text-zinc-600" />
              <span>Track</span>
            </Link>
            <Link
              href={isSignedIn ? "/account" : "/login"}
              title={isSignedIn ? "My Account" : "Sign In"}
              aria-label={isSignedIn ? "My Account" : "Sign In"}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-stone-300 hover:bg-stone-50"
            >
              <User className="h-3.5 w-3.5 text-zinc-600" />
              <span>{isSignedIn ? "Account" : "Sign in"}</span>
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Shopping bag"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-800 hover:border-stone-400 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#7c2d4a]" />
              <span className="hidden sm:inline">Bag</span>
              <span className="tabular-nums text-xs font-semibold text-zinc-700">
                {cart.itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-white border-r border-stone-200">
            <div className="flex h-16 items-center justify-between border-b border-stone-200 px-4">
              <span className="font-display text-xl font-semibold text-zinc-900">
                Glossory
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-zinc-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 border-b border-stone-100">
              <HeaderSearch />
            </div>
            <nav className="flex-1 overflow-y-auto p-4 space-y-4">
              {categories.map((cat) => (
                <div key={cat.id}>
                  <Link
                    href={cat.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1.5 text-sm font-semibold text-zinc-900 hover:text-[#7c2d4a]"
                  >
                    {cat.name}
                  </Link>
                  {cat.children.length > 0 ? (
                    <div className="ml-3 mt-1 space-y-1 border-l border-stone-200 pl-3">
                      {cat.children.map((child) => (
                        <Link
                          key={child.id}
                          href={child.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1 text-sm text-zinc-600 hover:text-[#7c2d4a]"
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              <div className="border-t border-stone-200 pt-3 space-y-2">
                <Link
                  href="/search"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1 text-sm font-medium text-zinc-800 hover:text-[#7c2d4a]"
                >
                  Browse All Products
                </Link>
                <Link
                  href="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1 text-sm font-medium text-zinc-800 hover:text-[#7c2d4a]"
                >
                  Track Order
                </Link>
                <Link
                  href={isSignedIn ? "/account" : "/login"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1 text-sm font-medium text-zinc-800 hover:text-[#7c2d4a]"
                >
                  {isSignedIn ? "My Account" : "Sign In / Register"}
                </Link>
              </div>
            </nav>
          </div>
        </div>
      ) : null}

      {/* Interactive Slide-Over Bag Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-zinc-900/40"
            onClick={closeDrawer}
          />
          <aside className="relative z-10 flex w-full max-w-md flex-col bg-white border-l border-stone-200">
            <div className="flex h-16 items-center justify-between border-b border-stone-200 px-5">
              <h2 className="text-base font-semibold text-zinc-900">
                Your Shopping Bag ({cart.itemCount})
              </h2>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close bag"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cartError ? (
              <div className="px-5 pt-3">
                <Alert variant="error">{cartError}</Alert>
              </div>
            ) : null}

            {cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-[#7c2d4a]">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-zinc-900">
                  Your bag is empty
                </h3>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-zinc-600">
                  Add authentic skincare, beauty, or daily multivitamin essentials to get started.
                </p>
                <Link
                  href="/search"
                  onClick={closeDrawer}
                  className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b] transition-colors"
                >
                  Browse Catalog
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto divide-y divide-stone-100 px-5">
                  {cart.items.map((item) => {
                    const busy = busyVariantId === item.variantId;
                    return (
                      <div key={item.variantId} className="flex gap-3 py-4">
                        <Link
                          href={`/p/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100"
                        >
                          {item.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbnailUrl}
                              alt={item.productName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-stone-400">
                              <Sparkles className="h-4 w-4" />
                            </div>
                          )}
                        </Link>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/p/${item.productSlug}`}
                              onClick={closeDrawer}
                              className="text-sm font-medium text-zinc-900 hover:text-[#7c2d4a] line-clamp-1"
                            >
                              {item.productName}
                            </Link>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void removeItem(item.variantId)}
                              aria-label={`Remove ${item.productName}`}
                              className="text-zinc-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <p className="mt-0.5 text-xs text-zinc-500">
                            {item.variantLabel}
                          </p>

                          {item.stockIssue ? (
                            <p className="mt-1 text-[11px] font-medium text-red-600">
                              {item.stockIssue}
                            </p>
                          ) : null}

                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-lg border border-stone-200">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void updateQty(item.variantId, item.qty - 1)
                                }
                                aria-label="Decrease quantity"
                                className="p-1.5 text-zinc-600 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-medium tabular-nums">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  busy ||
                                  !item.sellable ||
                                  item.qty >= item.availableQty
                                }
                                onClick={() =>
                                  void updateQty(item.variantId, item.qty + 1)
                                }
                                aria-label="Increase quantity"
                                className="p-1.5 text-zinc-600 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="text-sm font-semibold tabular-nums text-zinc-900">
                              {formatBdt(item.lineTotalPaisa)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-stone-200 p-5 space-y-3 bg-stone-50/70">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-600">Subtotal</span>
                    <span className="text-base font-semibold tabular-nums text-zinc-900">
                      {formatBdt(cart.subtotalPaisa)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    Inside Dhaka (৳70) or Outside Dhaka (৳130) calculated at checkout.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Link
                      href="/cart"
                      onClick={closeDrawer}
                      className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-stone-50 transition-colors"
                    >
                      View Bag
                    </Link>
                    <Link
                      href="/checkout"
                      onClick={closeDrawer}
                      className="inline-flex items-center justify-center rounded-lg bg-[#7c2d4a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#65223b] transition-colors"
                    >
                      Checkout
                    </Link>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      ) : null}

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white mt-16">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-display text-xl font-semibold text-zinc-900">
                Glossory
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 max-w-xs">
                Direct-to-customer women&apos;s beauty, skincare, and daily multivitamins sourced with batch and expiry transparency for Bangladesh.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                Categories
              </h3>
              <ul className="mt-3 space-y-2">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={cat.href}
                      className="text-xs text-zinc-600 hover:text-[#7c2d4a]"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/search"
                    className="text-xs text-zinc-600 hover:text-[#7c2d4a]"
                  >
                    Shop All Products
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                Customer Care
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-600">
                <li>
                  <Link href="/track" className="hover:text-[#7c2d4a]">
                    Track Your Order
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="hover:text-[#7c2d4a]">
                    Shopping Bag
                  </Link>
                </li>
                <li>
                  <Link
                    href={isSignedIn ? "/account" : "/login"}
                    className="hover:text-[#7c2d4a]"
                  >
                    {isSignedIn ? "My Account" : "Sign In / Register"}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                Bangladesh Delivery
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-600">
                <li>Inside Dhaka: ৳70 (1–2 business days)</li>
                <li>Outside Dhaka: ৳130 (2–4 business days)</li>
                <li>
                  <Link href="/admin" className="hover:text-[#7c2d4a]">
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-stone-100 pt-6 text-xs text-zinc-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p>© {new Date().getFullYear()} Glossory Commerce. All rights reserved.</p>
            <p>Currency: Bangladeshi Taka (BDT ৳)</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
