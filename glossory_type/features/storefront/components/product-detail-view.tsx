"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useCart } from "@/features/cart/components/cart-provider";
import type {
  StorefrontProductDetail,
  StorefrontProductVariant,
} from "@/features/storefront/services/storefront-service";
import { formatBdt } from "@/lib/format";
import { ProductCard } from "./product-card";

function findBestVariantForAxisSelection(
  variants: StorefrontProductVariant[],
  current: StorefrontProductVariant,
  axisCode: string,
  optionValue: string
): StorefrontProductVariant {
  const desired = { ...current.optionValuesJson, [axisCode]: optionValue };
  const exact = variants.find((v) =>
    Object.entries(desired).every(
      ([key, val]) => v.optionValuesJson[key] === val
    )
  );
  if (exact) {
    return exact;
  }

  return (
    variants.find(
      (v) => v.optionValuesJson[axisCode] === optionValue && v.sellable
    ) ??
    variants.find((v) => v.optionValuesJson[axisCode] === optionValue) ??
    current
  );
}

export function ProductDetailView({
  product,
}: {
  product: StorefrontProductDetail;
}) {
  const router = useRouter();
  const { addItem, busyVariantId, error: cartError, clearError } = useCart();
  const defaultVariant =
    product.variants.find((v) => v.sellable) ?? product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(
    defaultVariant?.id ?? ""
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [openSectionKey, setOpenSectionKey] = useState<string | null>(
    product.richSections[0]?.key ?? null
  );
  const [bagFeedback, setBagFeedback] = useState<string | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVariant;

  const activeImage = product.media[selectedImageIdx] ?? product.media[0] ?? null;

  const hasDiscount =
    selectedVariant?.compareAtPaisa !== null &&
    selectedVariant?.compareAtPaisa !== undefined &&
    selectedVariant.compareAtPaisa > selectedVariant.pricePaisa;

  const discountPercent =
    hasDiscount && selectedVariant?.compareAtPaisa
      ? Math.round(
          ((selectedVariant.compareAtPaisa - selectedVariant.pricePaisa) /
            selectedVariant.compareAtPaisa) *
            100
        )
      : null;

  const maxQty = selectedVariant?.sellable
    ? Math.max(1, selectedVariant.availableQty)
    : 1;
  const isAddingThisVariant =
    Boolean(selectedVariant) && busyVariantId === selectedVariant?.id;

  async function handleActionClick(intent: "bag" | "buy") {
    if (!selectedVariant || !selectedVariant.sellable) {
      return;
    }
    clearError();
    setBagFeedback(null);

    const ok = await addItem(selectedVariant.id, quantity, intent === "bag");
    if (!ok) {
      return;
    }

    if (intent === "buy") {
      router.push("/checkout");
    } else {
      setBagFeedback(`Added ${quantity} × ${product.name} to your bag.`);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 pb-28 md:pb-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
        <Link href="/" className="hover:text-[#7c2d4a]">
          Home
        </Link>
        {product.breadcrumbs.map((crumb) => (
          <span key={crumb.id} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
            <Link href={crumb.href} className="hover:text-[#7c2d4a]">
              {crumb.name}
            </Link>
          </span>
        ))}
        <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
        <span className="font-medium text-zinc-800 truncate max-w-[220px]">
          {product.name}
        </span>
      </nav>

      {/* Main Two-Column Product Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-stone-200 bg-white">
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImage.url}
                alt={activeImage.alt || product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-stone-100 text-stone-400">
                <Sparkles className="h-10 w-10 stroke-[1.5]" />
                <span className="text-sm font-medium text-stone-500">
                  {product.brandName ?? product.category.name}
                </span>
              </div>
            )}
            {discountPercent ? (
              <span className="absolute left-3 top-3 rounded-full bg-[#7c2d4a] px-3 py-1 text-xs font-semibold text-white">
                Save {discountPercent}%
              </span>
            ) : null}
          </div>

          {product.media.length > 1 ? (
            <div className="grid grid-cols-5 gap-2.5">
              {product.media.map((img, idx) => (
                <button
                  key={`${img.key}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-square overflow-hidden rounded-lg border transition-colors cursor-pointer ${
                    idx === selectedImageIdx
                      ? "border-[#7c2d4a] ring-2 ring-[#7c2d4a]/25"
                      : "border-stone-200 hover:border-stone-400"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.alt || `${product.name} image ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Product Details & Purchase Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            {product.brandName ? (
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7c2d4a]">
                {product.brandName}
              </p>
            ) : null}
            <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl text-balance">
              {product.name}
            </h1>
            {product.shortSummary ? (
              <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-zinc-600 text-pretty">
                {product.shortSummary}
              </p>
            ) : null}
          </div>

          {/* Price & Stock */}
          {selectedVariant ? (
            <div className="flex flex-wrap items-center gap-3 border-y border-stone-200 py-4">
              <div className="flex items-baseline gap-2.5 tabular-nums">
                <span className="text-2xl font-semibold text-zinc-900">
                  {formatBdt(selectedVariant.pricePaisa)}
                </span>
                {hasDiscount && selectedVariant.compareAtPaisa ? (
                  <span className="text-base text-zinc-400 line-through">
                    {formatBdt(selectedVariant.compareAtPaisa)}
                  </span>
                ) : null}
              </div>

              {selectedVariant.sellable ? (
                selectedVariant.availableQty <= 5 ? (
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                    Only {selectedVariant.availableQty} left
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    In stock
                  </span>
                )
              ) : (
                <span className="rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                  Out of stock
                </span>
              )}
            </div>
          ) : null}

          {/* Variant Axes Picker */}
          {selectedVariant && product.variantAxes.length > 0 ? (
            <div className="space-y-4">
              {product.variantAxes.map((axis) => (
                <div key={axis.code}>
                  <p className="text-xs font-semibold text-zinc-800">
                    {axis.label}:{" "}
                    <span className="font-normal text-zinc-600">
                      {selectedVariant.optionValuesJson[axis.code] ?? "Select"}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {axis.options.map((opt) => {
                      const active =
                        selectedVariant.optionValuesJson[axis.code] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            const nextVariant = findBestVariantForAxisSelection(
                              product.variants,
                              selectedVariant,
                              axis.code,
                              opt
                            );
                            setSelectedVariantId(nextVariant.id);
                            setQuantity(1);
                            setBagFeedback(null);
                          }}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-[#7c2d4a] bg-rose-50 text-[#7c2d4a]"
                              : "border-stone-300 bg-white text-zinc-800 hover:border-stone-400"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : selectedVariant && product.variants.length > 1 ? (
            <div>
              <p className="text-xs font-semibold text-zinc-800">Option</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                      setBagFeedback(null);
                    }}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      v.id === selectedVariant.id
                        ? "border-[#7c2d4a] bg-rose-50 text-[#7c2d4a]"
                        : "border-stone-300 bg-white text-zinc-800 hover:border-stone-400"
                    }`}
                  >
                    {v.sku} · {formatBdt(v.pricePaisa)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Quantity & Actions */}
          {selectedVariant ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={!selectedVariant.sellable || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-zinc-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums text-zinc-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={!selectedVariant.sellable || quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="p-2.5 text-zinc-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Button
                  disabled={!selectedVariant.sellable}
                  loading={isAddingThisVariant}
                  onClick={() => void handleActionClick("bag")}
                  className="flex-1 min-w-[180px] py-2.5"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {selectedVariant.sellable ? "Add to Bag" : "Out of Stock"}
                </Button>

                <Button
                  variant="secondary"
                  disabled={!selectedVariant.sellable}
                  loading={isAddingThisVariant}
                  onClick={() => void handleActionClick("buy")}
                  className="py-2.5"
                >
                  Buy Now
                </Button>
              </div>

              {cartError ? <Alert variant="error">{cartError}</Alert> : null}
              {bagFeedback ? <Alert variant="success">{bagFeedback}</Alert> : null}

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500 tabular-nums">
                <span>SKU: {selectedVariant.sku}</span>
                {selectedVariant.batchNumber ? (
                  <span>Batch: {selectedVariant.batchNumber}</span>
                ) : null}
                {selectedVariant.expiryDate ? (
                  <span>Best before: {selectedVariant.expiryDate}</span>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Delivery & Authenticity Guarantees */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#7c2d4a]" />
              <div className="text-xs">
                <p className="font-semibold text-zinc-900">
                  Bangladesh Delivery
                </p>
                <p className="mt-0.5 text-zinc-600">
                  Dhaka 1–2 days (৳70) · Nationwide 2–4 days (৳130)
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="text-xs">
                <p className="font-semibold text-zinc-900">
                  Expiry & Batch Verified
                </p>
                <p className="mt-0.5 text-zinc-600">
                  Authentic stock inspected before dispatch
                </p>
              </div>
            </div>
          </div>

          {/* Product Attribute Specs */}
          {product.specs.length > 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                Specifications
              </h2>
              <dl className="mt-3 grid grid-cols-1 gap-y-2.5 gap-x-4 sm:grid-cols-2">
                {product.specs.map((spec) => (
                  <div key={spec.code} className="text-xs">
                    <dt className="text-zinc-500">{spec.label}</dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {spec.values.join(", ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          {/* Accordion Tabs (Ingredients, Usage, Disclaimers) */}
          {product.richSections.length > 0 ? (
            <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
              {product.richSections.map((section) => {
                const isOpen = openSectionKey === section.key;
                return (
                  <div key={section.key}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenSectionKey(isOpen ? null : section.key)
                      }
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-zinc-900 hover:bg-stone-50 transition-colors cursor-pointer"
                    >
                      <span>{section.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-zinc-500 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen ? (
                      <div className="px-4 pb-4 text-sm leading-relaxed text-zinc-700 max-w-[65ch] text-pretty">
                        {section.body}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {/* Related Products */}
      {product.relatedProducts.length > 0 ? (
        <section className="mt-16 border-t border-stone-200 pt-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl font-semibold text-zinc-900">
              More in {product.category.name}
            </h2>
            <Link
              href={
                product.breadcrumbs[product.breadcrumbs.length - 1]?.href ??
                "/search"
              }
              className="text-xs font-medium text-[#7c2d4a] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {product.relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Sticky Mobile Bottom Bar */}
      {selectedVariant ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white px-4 py-3 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="tabular-nums">
              <p className="text-xs text-zinc-500 truncate max-w-[140px]">
                {selectedVariant.sku}
              </p>
              <p className="text-base font-semibold text-zinc-900">
                {formatBdt(selectedVariant.pricePaisa)}
              </p>
            </div>
            <Button
              disabled={!selectedVariant.sellable}
              loading={isAddingThisVariant}
              onClick={() => void handleActionClick("bag")}
              className="flex-1"
            >
              <ShoppingBag className="h-4 w-4" />
              {selectedVariant.sellable ? "Add to Bag" : "Out of Stock"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
