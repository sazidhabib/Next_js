import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { placeOrderFromCart } from "@/features/orders/services/checkout-service";
import { checkoutSchema } from "@/features/orders/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";
import {
  assertCheckoutRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(await headers());
    assertCheckoutRateLimit(ip);

    const rawBody = await parseJsonBody(request);
    const input = checkoutSchema.parse(rawBody);
    assertCheckoutRateLimit(ip, input.customerPhone);

    const outcome = await placeOrderFromCart(input);
    return NextResponse.json(outcome, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
