import { CategoryStudio } from "@/features/catalog/components/category-studio";
import { listAttributeDefinitions } from "@/features/catalog/services/attribute-service";
import { listCategories } from "@/features/catalog/services/category-service";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const [{ flat, tree }, attributes] = await Promise.all([
    listCategories(),
    listAttributeDefinitions(),
  ]);

  return (
    <CategoryStudio
      initialFlat={flat}
      initialTree={tree}
      allAttributes={attributes}
    />
  );
}
