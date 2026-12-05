import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import { createBrand, listBrands } from "@/features/catalog/services/brand-service";
import { createBrandSchema } from "@/features/catalog/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function GET() {
  try {
    await requireAdmin();
    const brands = await listBrands();
    return NextResponse.json({ brands }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await parseJsonBody(request);
    const input = createBrandSchema.parse(rawBody);
    const brand = await createBrand(input);
    return NextResponse.json({ brand }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
