import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { trackOrderByNumberAndPhone } from "@/features/orders/services/order-service";
import { trackOrderSchema } from "@/features/orders/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";
import {
  assertOrderTrackRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(await headers());
    assertOrderTrackRateLimit(ip);

    const rawBody = await parseJsonBody(request);
    const input = trackOrderSchema.parse(rawBody);
    const order = await trackOrderByNumberAndPhone(
      input.orderNumber,
      input.phone
    );

    if (!order) {
      return NextResponse.json(
        { error: "No matching order found for that Order ID and phone number" },
        { status: 404 }
      );
    }

    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
