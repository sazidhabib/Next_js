import { z } from "zod";

export const addCartItemSchema = z.object({
  variantId: z.string().uuid("Invalid variant ID"),
  qty: z.coerce
    .number()
    .int()
    .min(1, "Quantity must be at least 1")
    .max(50, "Maximum 50 units per item"),
});

export const updateCartItemSchema = z.object({
  qty: z.coerce
    .number()
    .int()
    .min(0, "Quantity cannot be negative")
    .max(50, "Maximum 50 units per item"),
});

export interface HydratedCartItem {
  id: string;
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  brandName: string | null;
  thumbnailUrl: string | null;
  sku: string;
  variantLabel: string;
  unitPricePaisa: number;
  compareAtPaisa: number | null;
  qty: number;
  lineTotalPaisa: number;
  availableQty: number;
  sellable: boolean;
  stockIssue: string | null;
}

export interface HydratedCart {
  id: string | null;
  items: HydratedCartItem[];
  subtotalPaisa: number;
  itemCount: number;
  hasStockIssues: boolean;
}
