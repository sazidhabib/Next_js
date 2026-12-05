import { NextResponse } from "next/server";
import { addToCart } from "@/features/cart/services/cart-service";
import { addCartItemSchema } from "@/features/cart/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function POST(request: Request) {
  try {
    const rawBody = await parseJsonBody(request);
    const input = addCartItemSchema.parse(rawBody);
    const cart = await addToCart(input.variantId, input.qty);
    return NextResponse.json({ cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
