import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  deleteShippingZone,
  updateShippingZone,
} from "@/features/shipping/services/shipping-service";
import { updateShippingZoneSchema } from "@/features/shipping/types/schemas";
import {
  handleApiError,
  parseJsonBody,
  parseUuidParam,
} from "@/lib/api-error";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = updateShippingZoneSchema.parse(rawBody);
    const zone = await updateShippingZone(
      parseUuidParam(id, "shipping zone ID"),
      input
    );
    return NextResponse.json({ zone }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    await deleteShippingZone(parseUuidParam(id, "shipping zone ID"));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
