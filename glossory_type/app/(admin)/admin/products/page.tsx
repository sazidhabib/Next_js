import { ProductList } from "@/features/catalog/components/product-list";
import { listCategories } from "@/features/catalog/services/category-service";
import { listAdminProducts } from "@/features/catalog/services/product-service";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [products, { flat: categories }] = await Promise.all([
    listAdminProducts(),
    listCategories(),
  ]);

  return <ProductList initialProducts={products} categories={categories} />;
}
