import { AdminOrdersTable } from "@/features/orders/components/admin-orders-table";
import { listAdminOrders } from "@/features/orders/services/order-service";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const orders = await listAdminOrders();
  return <AdminOrdersTable initialOrders={orders} />;
}
