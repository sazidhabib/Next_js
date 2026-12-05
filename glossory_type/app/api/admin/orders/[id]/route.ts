import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  getAdminOrderById,
  transitionAdminOrderStatus,
} from "@/features/orders/services/order-service";
import { adminTransitionOrderSchema } from "@/features/orders/types/schemas";
import {
  handleApiError,
  parseJsonBody,
  parseUuidParam,
} from "@/lib/api-error";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const order = await getAdminOrderById(parseUuidParam(id, "order ID"));
    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = adminTransitionOrderSchema.parse(rawBody);
    const order = await transitionAdminOrderStatus(
      parseUuidParam(id, "order ID"),
      input,
      admin.id
    );
    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
