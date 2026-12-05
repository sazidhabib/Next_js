import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  createCategory,
  listCategories,
} from "@/features/catalog/services/category-service";
import { createCategorySchema } from "@/features/catalog/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function GET() {
  try {
    await requireAdmin();
    const data = await listCategories();
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await parseJsonBody(request);
    const input = createCategorySchema.parse(rawBody);
    const category = await createCategory(input);
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
