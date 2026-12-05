import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  blockPhone,
  blockPhoneSchema,
  listBlockedPhones,
} from "@/features/orders/services/blocklist-service";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function GET() {
  try {
    await requireAdmin();
    const blockedPhones = await listBlockedPhones();
    return NextResponse.json({ blockedPhones }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await parseJsonBody(request);
    const input = blockPhoneSchema.parse(rawBody);
    const record = await blockPhone(input);
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
