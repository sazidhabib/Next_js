import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import { deleteBrand } from "@/features/catalog/services/brand-service";
import { handleApiError, parseUuidParam } from "@/lib/api-error";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    await deleteBrand(parseUuidParam(id, "brand ID"));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
