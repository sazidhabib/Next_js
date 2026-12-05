import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  createShippingZone,
  listShippingZones,
} from "@/features/shipping/services/shipping-service";
import { createShippingZoneSchema } from "@/features/shipping/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function GET() {
  try {
    await requireAdmin();
    const zones = await listShippingZones();
    return NextResponse.json({ zones }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await parseJsonBody(request);
    const input = createShippingZoneSchema.parse(rawBody);
    const zone = await createShippingZone(input);
    return NextResponse.json({ zone }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
