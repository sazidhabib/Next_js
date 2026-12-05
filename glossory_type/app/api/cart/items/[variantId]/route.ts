import { NextResponse } from "next/server";
import {
  removeCartItem,
  updateCartItemQty,
} from "@/features/cart/services/cart-service";
import { updateCartItemSchema } from "@/features/cart/types/schemas";
import {
  handleApiError,
  parseJsonBody,
  parseUuidParam,
} from "@/lib/api-error";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ variantId: string }> }
) {
  try {
    const { variantId } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = updateCartItemSchema.parse(rawBody);
    const cart = await updateCartItemQty(
      parseUuidParam(variantId, "variant ID"),
      input.qty
    );
    return NextResponse.json({ cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ variantId: string }> }
) {
  try {
    const { variantId } = await context.params;
    const cart = await removeCartItem(parseUuidParam(variantId, "variant ID"));
    return NextResponse.json({ cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
