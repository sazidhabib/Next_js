import type { Metadata } from "next";
import { getCurrentSession } from "@/features/auth/services/session";
import { CheckoutForm } from "@/features/orders/components/checkout-form";
import { listCustomerAddresses } from "@/features/orders/services/order-service";
import { listShippingZones } from "@/features/shipping/services/shipping-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [rawSearch, zones, session] = await Promise.all([
    searchParams,
    listShippingZones({ activeOnly: true }),
    getCurrentSession(),
  ]);

  const savedAddresses = session
    ? await listCustomerAddresses(session.user.id)
    : [];

  const rawPayment = Array.isArray(rawSearch.payment)
    ? rawSearch.payment[0]
    : rawSearch.payment;

  let paymentBanner: string | undefined;
  if (rawPayment === "failed") {
    paymentBanner =
      "Your online payment could not be completed. No charge was confirmed; any reserved stock has been released.";
  } else if (rawPayment === "cancelled") {
    paymentBanner =
      "Online payment was cancelled. Your order was not finalized.";
  } else if (rawPayment === "verification_failed") {
    paymentBanner =
      "Payment verification did not succeed. Please contact support or try again.";
  }

  return (
    <CheckoutForm
      zones={zones}
      savedAddresses={savedAddresses}
      userProfile={
        session
          ? {
              name: session.user.name,
              email: session.user.email,
              phone: session.user.phone,
            }
          : null
      }
      paymentBanner={paymentBanner}
    />
  );
}
