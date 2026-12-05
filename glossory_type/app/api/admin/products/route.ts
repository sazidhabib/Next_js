import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  createProduct,
  listAdminProducts,
} from "@/features/catalog/services/product-service";
import { upsertProductSchema } from "@/features/catalog/types/schemas";
import {
  handleApiError,
  parseJsonBody,
  parseUuidParam,
} from "@/lib/api-error";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const search = url.searchParams.get("search") ?? undefined;
    const rawCategoryId = url.searchParams.get("categoryId");
    const rawStatus = url.searchParams.get("status");

    const status =
      rawStatus === "DRAFT" || rawStatus === "ACTIVE" || rawStatus === "ARCHIVED"
        ? rawStatus
        : undefined;

    const categoryId = rawCategoryId
      ? parseUuidParam(rawCategoryId, "categoryId")
      : undefined;

    const products = await listAdminProducts({ search, categoryId, status });
    return NextResponse.json({ products }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await parseJsonBody(request);
    const input = upsertProductSchema.parse(rawBody);
    const product = await createProduct(input);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
