import { NextResponse } from "next/server";
import { confirmOnlineOrderPayment } from "@/features/orders/services/order-service";
import { parseSslCommerzFormPayload } from "@/features/payments/services/sslcommerz-payload";
import { getEnv } from "@/lib/env";

export async function POST(request: Request) {
  const { APP_URL } = getEnv();
  const baseUrl = APP_URL.replace(/\/+$/, "");

  try {
    const payload = await parseSslCommerzFormPayload(request);
    const tranId = String(payload.tran_id ?? "").trim();
    const valId = String(payload.val_id ?? "").trim();

    if (!tranId || !valId) {
      return NextResponse.redirect(
        `${baseUrl}/checkout?payment=failed`,
        { status: 303 }
      );
    }

    await confirmOnlineOrderPayment({
      orderNumber: tranId,
      valId,
      rawPayload: payload,
    });

    return NextResponse.redirect(
      `${baseUrl}/order/confirmed?order=${encodeURIComponent(tranId)}&method=SSLCOMMERZ`,
      { status: 303 }
    );
  } catch {
    return NextResponse.redirect(
      `${baseUrl}/checkout?payment=verification_failed`,
      { status: 303 }
    );
  }
}
