import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/features/auth/services/session";
import { CustomerAccountView } from "@/features/orders/components/customer-account-view";
import {
  listCustomerAddresses,
  listCustomerOrders,
} from "@/features/orders/services/order-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Account",
};

export default async function CustomerAccountPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/account");
  }

  const [orders, addresses] = await Promise.all([
    listCustomerOrders(session.user.id),
    listCustomerAddresses(session.user.id),
  ]);

  return (
    <CustomerAccountView
      user={session.user}
      initialOrders={orders}
      initialAddresses={addresses}
    />
  );
}
