import { NextResponse } from "next/server";
import { searchStorefrontProducts } from "@/features/storefront/services/storefront-service";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    const rawLimit = Number(url.searchParams.get("limit") ?? "6");
    const limit = Number.isFinite(rawLimit)
      ? Math.min(10, Math.max(1, Math.trunc(rawLimit)))
      : 6;

    if (q.length < 2) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const matches = await searchStorefrontProducts({
      q,
      sort: "newest",
      inStock: false,
      attributes: {},
    });

    const results = matches.slice(0, limit).map((item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      brandName: item.brandName,
      categoryName: item.categoryName,
      thumbnailUrl: item.thumbnailUrl,
      minPricePaisa: item.minPricePaisa,
      inStock: item.inStock,
    }));

    return NextResponse.json({ results }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
