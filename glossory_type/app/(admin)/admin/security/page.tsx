import { BlockedPhonesStudio } from "@/features/orders/components/blocked-phones-studio";
import { listBlockedPhones } from "@/features/orders/services/blocklist-service";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  const records = await listBlockedPhones();
  return <BlockedPhonesStudio initialRecords={records} />;
}
