"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import type { HydratedCart } from "@/features/cart/types/schemas";

interface CartContextValue {
  cart: HydratedCart;
  drawerOpen: boolean;
  busyVariantId: string | null;
  error: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  clearError: () => void;
  refreshCart: () => Promise<void>;
  addItem: (variantId: string, qty: number, openAfter?: boolean) => Promise<boolean>;
  updateQty: (variantId: string, qty: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  initialCart,
  children,
}: {
  initialCart: HydratedCart;
  children: ReactNode;
}) {
  const [cart, setCart] = useState<HydratedCart>(initialCart);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busyVariantId, setBusyVariantId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const clearError = useCallback(() => setError(null), []);

  const refreshCart = useCallback(async () => {
    const res = await fetch("/api/cart", { cache: "no-store" });
    const data = (await res.json()) as { cart?: HydratedCart };
    if (res.ok && data.cart) {
      setCart(data.cart);
    }
  }, []);

  const addItem = useCallback(
    async (variantId: string, qty: number, openAfter = true) => {
      setBusyVariantId(variantId);
      setError(null);
      try {
        const res = await fetch("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variantId, qty }),
        });
        const data = (await res.json()) as {
          cart?: HydratedCart;
          error?: string;
        };
        if (!res.ok || !data.cart) {
          setError(data.error || "Unable to add item to bag");
          return false;
        }
        setCart(data.cart);
        if (openAfter) {
          setDrawerOpen(true);
        }
        return true;
      } catch {
        setError("Network error while adding item to bag");
        return false;
      } finally {
        setBusyVariantId(null);
      }
    },
    []
  );

  const updateQty = useCallback(async (variantId: string, qty: number) => {
    setBusyVariantId(variantId);
    setError(null);
    try {
      const res = await fetch(
        `/api/cart/items/${encodeURIComponent(variantId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qty }),
        }
      );
      const data = (await res.json()) as {
        cart?: HydratedCart;
        error?: string;
      };
      if (!res.ok || !data.cart) {
        setError(data.error || "Unable to update quantity");
        return;
      }
      setCart(data.cart);
    } catch {
      setError("Network error while updating bag");
    } finally {
      setBusyVariantId(null);
    }
  }, []);

  const removeItem = useCallback(async (variantId: string) => {
    setBusyVariantId(variantId);
    setError(null);
    try {
      const res = await fetch(
        `/api/cart/items/${encodeURIComponent(variantId)}`,
        {
          method: "DELETE",
        }
      );
      const data = (await res.json()) as {
        cart?: HydratedCart;
        error?: string;
      };
      if (!res.ok || !data.cart) {
        setError(data.error || "Unable to remove item");
        return;
      }
      setCart(data.cart);
    } catch {
      setError("Network error while updating bag");
    } finally {
      setBusyVariantId(null);
    }
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        drawerOpen,
        busyVariantId,
        error,
        openDrawer,
        closeDrawer,
        clearError,
        refreshCart,
        addItem,
        updateQty,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
