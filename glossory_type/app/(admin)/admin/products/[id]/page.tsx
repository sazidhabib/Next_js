import { notFound } from "next/navigation";
import { ProductEditor } from "@/features/catalog/components/product-editor";
import { listBrands } from "@/features/catalog/services/brand-service";
import { listCategories } from "@/features/catalog/services/category-service";
import { getAdminProductById } from "@/features/catalog/services/product-service";
import { NotFoundError, parseUuidParam, ValidationError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let validId: string;
  try {
    validId = parseUuidParam(id, "product ID");
  } catch (err) {
    if (err instanceof ValidationError) {
      notFound();
    }
    throw err;
  }

  const [{ flat: categories }, brands, product] = await Promise.all([
    listCategories(),
    listBrands(),
    getAdminProductById(validId).catch((err) => {
      if (err instanceof NotFoundError) {
        return null;
      }
      throw err;
    }),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <ProductEditor
      mode="edit"
      categories={categories}
      initialBrands={brands}
      initialProduct={product}
    />
  );
}
