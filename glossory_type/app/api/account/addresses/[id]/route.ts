import { NextResponse } from "next/server";
import { requireUser } from "@/features/auth/services/session";
import { deleteCustomerAddress } from "@/features/orders/services/order-service";
import { handleApiError, parseUuidParam } from "@/lib/api-error";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await deleteCustomerAddress(user.id, parseUuidParam(id, "address ID"));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
