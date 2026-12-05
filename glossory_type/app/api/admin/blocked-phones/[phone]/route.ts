import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import { unblockPhone } from "@/features/orders/services/blocklist-service";
import { handleApiError } from "@/lib/api-error";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ phone: string }> }
) {
  try {
    await requireAdmin();
    const { phone } = await context.params;
    await unblockPhone(decodeURIComponent(phone));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
