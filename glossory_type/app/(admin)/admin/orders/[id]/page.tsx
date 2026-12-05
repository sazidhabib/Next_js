import { notFound } from "next/navigation";
import { AdminOrderDetailView } from "@/features/orders/components/admin-order-detail";
import { getAdminOrderById } from "@/features/orders/services/order-service";
import { NotFoundError, parseUuidParam, ValidationError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let validId: string;
  try {
    validId = parseUuidParam(id, "order ID");
  } catch (err) {
    if (err instanceof ValidationError) {
      notFound();
    }
    throw err;
  }

  const order = await getAdminOrderById(validId).catch((err) => {
    if (err instanceof NotFoundError) {
      return null;
    }
    throw err;
  });

  if (!order) {
    notFound();
  }

  return <AdminOrderDetailView initialOrder={order} />;
}
