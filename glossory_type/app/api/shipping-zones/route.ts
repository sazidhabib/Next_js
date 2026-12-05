import { NextResponse } from "next/server";
import { listShippingZones } from "@/features/shipping/services/shipping-service";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const zones = await listShippingZones({ activeOnly: true });
    return NextResponse.json({ zones }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
