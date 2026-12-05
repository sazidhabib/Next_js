import { NextResponse } from "next/server";
import { getActiveCart } from "@/features/cart/services/cart-service";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cart = await getActiveCart();
    return NextResponse.json({ cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
