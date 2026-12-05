import { AttributeStudio } from "@/features/catalog/components/attribute-studio";
import { listAttributeDefinitions } from "@/features/catalog/services/attribute-service";

export const dynamic = "force-dynamic";

export default async function AdminAttributesPage() {
  const attributes = await listAttributeDefinitions();
  return <AttributeStudio initialAttributes={attributes} />;
}
