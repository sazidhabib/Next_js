import type { Metadata } from "next";
import { OrderTracker } from "@/features/orders/components/order-tracker";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Order",
};

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const orderParam = Array.isArray(params.order)
    ? params.order[0]
    : params.order;

  return <OrderTracker initialOrderNumber={orderParam ?? ""} />;
}
