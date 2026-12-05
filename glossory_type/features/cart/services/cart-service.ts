import { randomBytes } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import {
  brands,
  cartItems,
  carts,
  products,
  productVariants,
} from "@/db/schema";
import { getCurrentSession } from "@/features/auth/services/session";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/api-error";
import { isVariantSellable } from "@/lib/format";
import type { HydratedCart, HydratedCartItem } from "../types/schemas";

export const CART_COOKIE_NAME = "glossory_cart";
const CART_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const EMPTY_CART: HydratedCart = {
  id: null,
  items: [],
  subtotalPaisa: 0,
  itemCount: 0,
  hasStockIssues: false,
};

function formatVariantLabel(
  optionValuesJson: Record<string, string>,
  sku: string
): string {
  const values = Object.values(optionValuesJson)
    .map((v) => v.trim())
    .filter(Boolean);
  return values.length > 0 ? values.join(" · ") : sku;
}

export async function hydrateCartById(cartId: string): Promise<HydratedCart> {
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      itemId: cartItems.id,
      qty: cartItems.qty,
      variantId: productVariants.id,
      sku: productVariants.sku,
      pricePaisa: productVariants.pricePaisa,
      compareAtPaisa: productVariants.compareAtPaisa,
      optionValuesJson: productVariants.optionValuesJson,
      stockQty: productVariants.stockQty,
      reservedQty: productVariants.reservedQty,
      expiryDate: productVariants.expiryDate,
      variantActive: productVariants.isActive,
      productId: products.id,
      productSlug: products.slug,
      productName: products.name,
      productStatus: products.status,
      mediaJson: products.mediaJson,
      brandName: brands.name,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(eq(cartItems.cartId, cartId))
    .orderBy(asc(cartItems.createdAt));

  const items: HydratedCartItem[] = rows.map((row) => {
    const availableQty = Math.max(0, row.stockQty - row.reservedQty);
    const sellable =
      row.productStatus === "ACTIVE" &&
      isVariantSellable(
        {
          isActive: row.variantActive,
          stockQty: row.stockQty,
          reservedQty: row.reservedQty,
          expiryDate: row.expiryDate,
        },
        now
      );

    let stockIssue: string | null = null;
    if (!sellable) {
      stockIssue = "Currently unavailable or expired";
    } else if (row.qty > availableQty) {
      stockIssue = `Only ${availableQty} available in stock`;
    }

    return {
      id: row.itemId,
      variantId: row.variantId,
      productId: row.productId,
      productSlug: row.productSlug,
      productName: row.productName,
      brandName: row.brandName,
      thumbnailUrl: row.mediaJson[0]?.url ?? null,
      sku: row.sku,
      variantLabel: formatVariantLabel(row.optionValuesJson ?? {}, row.sku),
      unitPricePaisa: row.pricePaisa,
      compareAtPaisa: row.compareAtPaisa,
      qty: row.qty,
      lineTotalPaisa: row.pricePaisa * row.qty,
      availableQty,
      sellable,
      stockIssue,
    };
  });

  const subtotalPaisa = items.reduce((sum, item) => sum + item.lineTotalPaisa, 0);
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
  const hasStockIssues = items.some((item) => item.stockIssue !== null);

  return {
    id: cartId,
    items,
    subtotalPaisa,
    itemCount,
    hasStockIssues,
  };
}

export async function findActiveCartRecord(): Promise<{
  id: string;
  userId: string | null;
  cartToken: string | null;
} | null> {
  const db = getDb();
  const session = await getCurrentSession();

  if (session) {
    const rows = await db
      .select({
        id: carts.id,
        userId: carts.userId,
        cartToken: carts.cartToken,
      })
      .from(carts)
      .where(eq(carts.userId, session.user.id))
      .limit(1);
    if (rows[0]) {
      return rows[0];
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const rows = await db
    .select({
      id: carts.id,
      userId: carts.userId,
      cartToken: carts.cartToken,
    })
    .from(carts)
    .where(eq(carts.cartToken, token))
    .limit(1);

  return rows[0] ?? null;
}

async function getOrCreateActiveCartId(): Promise<string> {
  const existing = await findActiveCartRecord();
  if (existing) {
    return existing.id;
  }

  const db = getDb();
  const session = await getCurrentSession();

  if (session) {
    const [created] = await db
      .insert(carts)
      .values({ userId: session.user.id })
      .returning({ id: carts.id });
    return created.id;
  }

  const token = randomBytes(24).toString("base64url");
  const expires = new Date(Date.now() + CART_COOKIE_TTL_MS);
  const [created] = await db
    .insert(carts)
    .values({ cartToken: token })
    .returning({ id: carts.id });

  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });

  return created.id;
}

export async function getActiveCart(): Promise<HydratedCart> {
  const cart = await findActiveCartRecord();
  if (!cart) {
    return EMPTY_CART;
  }
  return hydrateCartById(cart.id);
}

async function loadSellableVariant(variantId: string) {
  const db = getDb();
  const now = new Date();
  const rows = await db
    .select({
      id: productVariants.id,
      stockQty: productVariants.stockQty,
      reservedQty: productVariants.reservedQty,
      expiryDate: productVariants.expiryDate,
      isActive: productVariants.isActive,
      productStatus: products.status,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(productVariants.id, variantId))
    .limit(1);

  const variant = rows[0];
  if (!variant) {
    throw new NotFoundError("Product variant not found");
  }

  const sellable =
    variant.productStatus === "ACTIVE" &&
    isVariantSellable(
      {
        isActive: variant.isActive,
        stockQty: variant.stockQty,
        reservedQty: variant.reservedQty,
        expiryDate: variant.expiryDate,
      },
      now
    );

  if (!sellable) {
    throw new ConflictError("This item is currently out of stock or unavailable");
  }

  return {
    availableQty: Math.max(0, variant.stockQty - variant.reservedQty),
  };
}

export async function addToCart(
  variantId: string,
  qty: number
): Promise<HydratedCart> {
  const { availableQty } = await loadSellableVariant(variantId);
  const cartId = await getOrCreateActiveCartId();
  const db = getDb();

  const existing = await db
    .select({ id: cartItems.id, qty: cartItems.qty })
    .from(cartItems)
    .where(
      and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId))
    )
    .limit(1);

  const nextQty = (existing[0]?.qty ?? 0) + qty;
  if (nextQty > 50) {
    throw new ValidationError("Maximum 50 units allowed per item");
  }
  if (nextQty > availableQty) {
    throw new ConflictError(`Only ${availableQty} unit(s) available in stock`);
  }

  if (existing[0]) {
    await db
      .update(cartItems)
      .set({ qty: nextQty, updatedAt: new Date() })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({
      cartId,
      variantId,
      qty: nextQty,
    });
  }

  return hydrateCartById(cartId);
}

export async function updateCartItemQty(
  variantId: string,
  qty: number
): Promise<HydratedCart> {
  const cart = await findActiveCartRecord();
  if (!cart) {
    return EMPTY_CART;
  }

  const db = getDb();
  if (qty <= 0) {
    await db
      .delete(cartItems)
      .where(
        and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId))
      );
    return hydrateCartById(cart.id);
  }

  const { availableQty } = await loadSellableVariant(variantId);
  if (qty > availableQty) {
    throw new ConflictError(`Only ${availableQty} unit(s) available in stock`);
  }

  const updated = await db
    .update(cartItems)
    .set({ qty, updatedAt: new Date() })
    .where(
      and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId))
    )
    .returning({ id: cartItems.id });

  if (!updated[0]) {
    throw new NotFoundError("Cart item not found");
  }

  return hydrateCartById(cart.id);
}

export async function removeCartItem(variantId: string): Promise<HydratedCart> {
  const cart = await findActiveCartRecord();
  if (!cart) {
    return EMPTY_CART;
  }

  const db = getDb();
  await db
    .delete(cartItems)
    .where(
      and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId))
    );

  return hydrateCartById(cart.id);
}

/**
 * Merges guest cart items into the signed-in user's cart, capping quantities
 * at available sellable stock and deleting the guest cart cookie.
 */
export async function mergeGuestCartIntoUser(userId: string): Promise<void> {
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (!guestToken) {
    return;
  }

  const db = getDb();
  const guestCartRows = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.cartToken, guestToken))
    .limit(1);

  const guestCart = guestCartRows[0];
  if (!guestCart) {
    cookieStore.delete(CART_COOKIE_NAME);
    return;
  }

  await db.transaction(async (tx) => {
    const guestItems = await tx
      .select({
        variantId: cartItems.variantId,
        qty: cartItems.qty,
      })
      .from(cartItems)
      .where(eq(cartItems.cartId, guestCart.id));

    if (guestItems.length > 0) {
      let userCartRows = await tx
        .select({ id: carts.id })
        .from(carts)
        .where(eq(carts.userId, userId))
        .limit(1);

      if (!userCartRows[0]) {
        userCartRows = await tx
          .insert(carts)
          .values({ userId })
          .returning({ id: carts.id });
      }
      const userCartId = userCartRows[0].id;

      for (const item of guestItems) {
        const variantRows = await tx
          .select({
            stockQty: productVariants.stockQty,
            reservedQty: productVariants.reservedQty,
          })
          .from(productVariants)
          .where(eq(productVariants.id, item.variantId))
          .limit(1);

        const available = Math.max(
          0,
          (variantRows[0]?.stockQty ?? 0) - (variantRows[0]?.reservedQty ?? 0)
        );
        if (available <= 0) {
          continue;
        }

        const existingUserItem = await tx
          .select({ id: cartItems.id, qty: cartItems.qty })
          .from(cartItems)
          .where(
            and(
              eq(cartItems.cartId, userCartId),
              eq(cartItems.variantId, item.variantId)
            )
          )
          .limit(1);

        const mergedQty = Math.min(
          available,
          50,
          (existingUserItem[0]?.qty ?? 0) + item.qty
        );

        if (existingUserItem[0]) {
          await tx
            .update(cartItems)
            .set({ qty: mergedQty, updatedAt: new Date() })
            .where(eq(cartItems.id, existingUserItem[0].id));
        } else {
          await tx.insert(cartItems).values({
            cartId: userCartId,
            variantId: item.variantId,
            qty: mergedQty,
          });
        }
      }
    }

    await tx.delete(carts).where(eq(carts.id, guestCart.id));
  });

  cookieStore.delete(CART_COOKIE_NAME);
}
