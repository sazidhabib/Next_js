import { CheckCircle2, PackageSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Confirmed",
};

export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const orderNumber = Array.isArray(params.order)
    ? params.order[0]
    : params.order;
  const method = Array.isArray(params.method)
    ? params.method[0]
    : params.method;

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold text-zinc-900">
          Thank you for your order
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {method === "SSLCOMMERZ"
            ? "Your online payment has been verified and your order is confirmed."
            : "Your Cash on Delivery order has been received and queued for confirmation."}
        </p>

        {orderNumber ? (
          <div className="mt-6 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3">
            <p className="text-xs text-zinc-500">Order Reference</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-zinc-900">
              {orderNumber}
            </p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={
              orderNumber
                ? `/track?order=${encodeURIComponent(orderNumber)}`
                : "/track"
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c2d4a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#65223b]"
          >
            <PackageSearch className="h-4 w-4" />
            Track Order
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-stone-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
