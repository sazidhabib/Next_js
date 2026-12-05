import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  deleteProduct,
  getAdminProductById,
  updateProduct,
} from "@/features/catalog/services/product-service";
import { upsertProductSchema } from "@/features/catalog/types/schemas";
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
    const product = await getAdminProductById(parseUuidParam(id, "product ID"));
    return NextResponse.json({ product }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = upsertProductSchema.parse(rawBody);
    const product = await updateProduct(
      parseUuidParam(id, "product ID"),
      input
    );
    return NextResponse.json({ product }, { status: 200 });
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
    await deleteProduct(parseUuidParam(id, "product ID"));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
