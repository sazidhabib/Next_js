import { ProductEditor } from "@/features/catalog/components/product-editor";
import { listBrands } from "@/features/catalog/services/brand-service";
import { listCategories } from "@/features/catalog/services/category-service";

export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
  const [{ flat: categories }, brands] = await Promise.all([
    listCategories(),
    listBrands(),
  ]);

  return (
    <ProductEditor
      mode="create"
      categories={categories}
      initialBrands={brands}
    />
  );
}
