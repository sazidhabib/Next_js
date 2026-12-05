"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { useCart } from "@/features/cart/components/cart-provider";
import { formatBdt } from "@/lib/format";

export function CartPageView() {
  const { cart, updateQty, removeItem, busyVariantId, error } = useCart();

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Your shopping bag is empty"
          description="Explore authentic skincare, beauty, and multivitamin essentials to start your order."
          action={
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b]"
            >
              Browse Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
        Shopping Bag ({cart.itemCount})
      </h1>

      {error ? (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {cart.items.map((item) => {
            const busy = busyVariantId === item.variantId;
            return (
              <div
                key={item.variantId}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  href={`/p/${item.productSlug}`}
                  className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100"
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
                      <Sparkles className="h-5 w-5" />
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  {item.brandName ? (
                    <p className="text-[11px] font-medium text-zinc-500">
                      {item.brandName}
                    </p>
                  ) : null}
                  <Link
                    href={`/p/${item.productSlug}`}
                    className="text-sm font-semibold text-zinc-900 hover:text-[#7c2d4a]"
                  >
                    {item.productName}
                  </Link>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {item.variantLabel} · SKU {item.sku}
                  </p>
                  <p className="mt-1 text-xs font-medium tabular-nums text-zinc-700">
                    {formatBdt(item.unitPricePaisa)} each
                  </p>
                  {item.stockIssue ? (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {item.stockIssue}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void updateQty(item.variantId, item.qty - 1)
                      }
                      aria-label="Decrease quantity"
                      className="p-2 text-zinc-600 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-medium tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      disabled={
                        busy || !item.sellable || item.qty >= item.availableQty
                      }
                      onClick={() =>
                        void updateQty(item.variantId, item.qty + 1)
                      }
                      aria-label="Increase quantity"
                      className="p-2 text-zinc-600 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="w-24 text-right text-sm font-semibold tabular-nums text-zinc-900">
                    {formatBdt(item.lineTotalPaisa)}
                  </span>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void removeItem(item.variantId)}
                    aria-label={`Remove ${item.productName}`}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-stone-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900">
              Order Summary
            </h2>
            <div className="space-y-2 border-y border-stone-100 py-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-600">Subtotal</span>
                <span className="font-semibold tabular-nums text-zinc-900">
                  {formatBdt(cart.subtotalPaisa)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-zinc-500">
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>
            </div>

            {cart.hasStockIssues ? (
              <Alert variant="warning">
                Please adjust unavailable or low-stock items before checking out.
              </Alert>
            ) : null}

            <Link
              href="/checkout"
              aria-disabled={cart.hasStockIssues}
              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
                cart.hasStockIssues
                  ? "pointer-events-none bg-stone-400"
                  : "bg-[#7c2d4a] hover:bg-[#65223b]"
              }`}
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/search"
              className="block text-center text-xs font-medium text-zinc-600 hover:text-[#7c2d4a]"
            >
              Continue Shopping
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
