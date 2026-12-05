import { NextResponse } from "next/server";
import { requireUser } from "@/features/auth/services/session";
import {
  createCustomerAddress,
  listCustomerAddresses,
} from "@/features/orders/services/order-service";
import { customerAddressSchema } from "@/features/orders/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function GET() {
  try {
    const user = await requireUser();
    const addresses = await listCustomerAddresses(user.id);
    return NextResponse.json({ addresses }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const rawBody = await parseJsonBody(request);
    const input = customerAddressSchema.parse(rawBody);
    const address = await createCustomerAddress(user.id, input);
    return NextResponse.json({ address }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
