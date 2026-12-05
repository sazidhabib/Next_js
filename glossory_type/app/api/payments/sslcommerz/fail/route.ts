import { NextResponse } from "next/server";
import { cancelPendingOnlineOrder } from "@/features/orders/services/order-service";
import { parseSslCommerzFormPayload } from "@/features/payments/services/sslcommerz-payload";
import { getEnv } from "@/lib/env";

export async function POST(request: Request) {
  const { APP_URL } = getEnv();
  const baseUrl = APP_URL.replace(/\/+$/, "");

  try {
    const payload = await parseSslCommerzFormPayload(request);
    const tranId = String(payload.tran_id ?? "").trim();
    if (tranId) {
      await cancelPendingOnlineOrder(tranId, "Online payment failed at gateway");
    }
  } catch {
    // Redirect gracefully regardless
  }

  return NextResponse.redirect(`${baseUrl}/checkout?payment=failed`, {
    status: 303,
  });
}
