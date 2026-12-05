import { ShippingZonesStudio } from "@/features/shipping/components/shipping-zones-studio";
import { listShippingZones } from "@/features/shipping/services/shipping-service";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage() {
  const zones = await listShippingZones();
  return <ShippingZonesStudio initialZones={zones} />;
}
