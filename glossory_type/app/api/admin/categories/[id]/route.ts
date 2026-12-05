import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  deleteCategory,
  getCategoryById,
  updateCategory,
} from "@/features/catalog/services/category-service";
import { updateCategorySchema } from "@/features/catalog/types/schemas";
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
    const category = await getCategoryById(parseUuidParam(id, "category ID"));
    return NextResponse.json({ category }, { status: 200 });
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
    const input = updateCategorySchema.parse(rawBody);
    const category = await updateCategory(
      parseUuidParam(id, "category ID"),
      input
    );
    return NextResponse.json({ category }, { status: 200 });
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
    await deleteCategory(parseUuidParam(id, "category ID"));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
