import { Sparkles } from "lucide-react";
import Link from "next/link";
import type { StorefrontProductCard } from "@/features/storefront/services/storefront-service";
import { formatBdt } from "@/lib/format";

export function ProductCard({
  product,
}: {
  product: StorefrontProductCard;
}) {
  return (
    <Link
      href={`/p/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-colors duration-150 hover:border-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c2d4a]/40"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
        {product.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.thumbnailUrl}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-stone-100 text-stone-400">
            <Sparkles className="h-6 w-6 stroke-[1.5]" />
            <span className="text-xs font-medium text-stone-500">
              {product.brandName ?? product.categoryName}
            </span>
          </div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.discountPercent ? (
            <span className="rounded-full bg-[#7c2d4a] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              -{product.discountPercent}%
            </span>
          ) : null}
          {!product.inStock ? (
            <span className="rounded-full bg-stone-900/85 px-2.5 py-0.5 text-[11px] font-medium text-white">
              Out of stock
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div>
          <p className="truncate text-xs font-medium text-zinc-500">
            {product.brandName
              ? `${product.brandName} · ${product.categoryName}`
              : product.categoryName}
          </p>
          <h3 className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-zinc-900 group-hover:text-[#7c2d4a] transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
            <span className="text-sm font-semibold text-zinc-900 sm:text-base">
              {formatBdt(product.minPricePaisa)}
            </span>
            {product.compareAtPaisa ? (
              <span className="text-xs text-zinc-400 line-through">
                {formatBdt(product.compareAtPaisa)}
              </span>
            ) : null}
          </div>
          {product.variantCount > 1 ? (
            <span className="shrink-0 text-[11px] text-zinc-500">
              {product.variantCount} options
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
