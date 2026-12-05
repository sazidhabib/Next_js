import type { Metadata } from "next";
import { CartPageView } from "@/features/cart/components/cart-page-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shopping Bag",
};

export default function CartPage() {
  return <CartPageView />;
}
