import { NextResponse } from "next/server";
import {
  cancelPendingOnlineOrder,
  confirmOnlineOrderPayment,
} from "@/features/orders/services/order-service";
import { parseSslCommerzFormPayload } from "@/features/payments/services/sslcommerz-payload";
import { handleApiError, ValidationError } from "@/lib/api-error";

export async function POST(request: Request) {
  try {
    const payload = await parseSslCommerzFormPayload(request);
    const tranId = String(payload.tran_id ?? "").trim();
    const valId = String(payload.val_id ?? "").trim();
    const status = String(payload.status ?? "").trim().toUpperCase();

    if (!tranId) {
      throw new ValidationError("Missing tran_id in IPN payload");
    }

    if (status === "FAILED" || status === "CANCELLED") {
      await cancelPendingOnlineOrder(
        tranId,
        `Online payment ${status.toLowerCase()} (IPN)`
      );
      return NextResponse.json({ ok: true, status }, { status: 200 });
    }

    if (!valId) {
      throw new ValidationError("Missing val_id in IPN payload");
    }

    const result = await confirmOnlineOrderPayment({
      orderNumber: tranId,
      valId,
      rawPayload: payload,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
