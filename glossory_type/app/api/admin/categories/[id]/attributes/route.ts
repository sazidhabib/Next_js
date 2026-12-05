import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  assignCategoryAttribute,
  getEffectiveCategoryAttributes,
  removeCategoryAttribute,
} from "@/features/catalog/services/category-service";
import { assignCategoryAttributeSchema } from "@/features/catalog/types/schemas";
import {
  handleApiError,
  parseJsonBody,
  parseUuidParam,
  ValidationError,
} from "@/lib/api-error";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const attributes = await getEffectiveCategoryAttributes(
      parseUuidParam(id, "category ID")
    );
    return NextResponse.json({ attributes }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = assignCategoryAttributeSchema.parse(rawBody);
    const attributes = await assignCategoryAttribute(
      parseUuidParam(id, "category ID"),
      input
    );
    return NextResponse.json({ attributes }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const url = new URL(request.url);
    const attributeId = url.searchParams.get("attributeId");
    if (!attributeId) {
      throw new ValidationError("Missing attributeId query parameter");
    }

    const attributes = await removeCategoryAttribute(
      parseUuidParam(id, "category ID"),
      parseUuidParam(attributeId, "attribute ID")
    );
    return NextResponse.json({ attributes }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
