import type { ReactNode } from "react";
import { getCurrentSession } from "@/features/auth/services/session";
import { CartProvider } from "@/features/cart/components/cart-provider";
import { getActiveCart } from "@/features/cart/services/cart-service";
import { StorefrontShell } from "@/features/storefront/components/storefront-shell";
import { getStorefrontNavigation } from "@/features/storefront/services/storefront-service";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [categories, cart, session] = await Promise.all([
    getStorefrontNavigation(),
    getActiveCart(),
    getCurrentSession(),
  ]);

  return (
    <CartProvider initialCart={cart}>
      <StorefrontShell
        categories={categories}
        isSignedIn={Boolean(session)}
      >
        {children}
      </StorefrontShell>
    </CartProvider>
  );
}
