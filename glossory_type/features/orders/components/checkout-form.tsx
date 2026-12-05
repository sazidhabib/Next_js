"use client";

import { Banknote, CreditCard, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { useCart } from "@/features/cart/components/cart-provider";
import { calculateShippingFeePaisa } from "@/features/orders/services/order-logic";
import type { CustomerAddressRecord } from "@/features/orders/services/order-service";
import type { ShippingZoneRecord } from "@/features/shipping/services/shipping-service";
import { formatBdt } from "@/lib/format";

const BD_DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Rajshahi",
  "Khulna",
  "Sylhet",
  "Barishal",
  "Rangpur",
  "Mymensingh",
];

export function CheckoutForm({
  zones,
  savedAddresses,
  userProfile,
  paymentBanner,
}: {
  zones: ShippingZoneRecord[];
  savedAddresses: CustomerAddressRecord[];
  userProfile: {
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
  paymentBanner?: string;
}) {
  const router = useRouter();
  const { cart, refreshCart } = useCart();

  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [customerName, setCustomerName] = useState(
    defaultAddress?.recipientName ?? userProfile?.name ?? ""
  );
  const [customerPhone, setCustomerPhone] = useState(
    defaultAddress?.phone ?? userProfile?.phone ?? ""
  );
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email ?? "");
  const [division, setDivision] = useState(
    defaultAddress?.division ?? "Dhaka"
  );
  const [district, setDistrict] = useState(
    defaultAddress?.district ?? "Dhaka"
  );
  const [area, setArea] = useState(defaultAddress?.area ?? "");
  const [streetAddress, setStreetAddress] = useState(
    defaultAddress?.streetAddress ?? ""
  );
  const [shippingZoneId, setShippingZoneId] = useState(zones[0]?.id ?? "");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "SSLCOMMERZ">(
    "COD"
  );
  const [notes, setNotes] = useState("");
  const [saveAddress, setSaveAddress] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    paymentBanner ?? null
  );

  const selectedZone =
    zones.find((z) => z.id === shippingZoneId) ?? zones[0] ?? null;
  const shippingFeePaisa = selectedZone
    ? calculateShippingFeePaisa(cart.subtotalPaisa, selectedZone)
    : 0;
  const totalPaisa = cart.subtotalPaisa + shippingFeePaisa;

  function applySavedAddress(addr: CustomerAddressRecord) {
    setCustomerName(addr.recipientName);
    setCustomerPhone(addr.phone);
    setDivision(addr.division);
    setDistrict(addr.district);
    setArea(addr.area);
    setStreetAddress(addr.streetAddress);

    const isDhaka = addr.district.trim().toLowerCase() === "dhaka";
    const matchedZone = zones.find((z) =>
      isDhaka ? z.code === "INSIDE_DHAKA" : z.code === "OUTSIDE_DHAKA"
    );
    if (matchedZone) {
      setShippingZoneId(matchedZone.id);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedZone || cart.items.length === 0 || cart.hasStockIssues) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingZoneId: selectedZone.id,
          division,
          district,
          area,
          streetAddress,
          paymentMethod,
          notes,
          saveAddress,
        }),
      });

      const data = (await res.json()) as {
        redirectUrl?: string;
        error?: string;
        details?: { fieldErrors?: Record<string, string[]> };
      };

      if (!res.ok || !data.redirectUrl) {
        const firstFieldErr = data.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : undefined;
        setError(firstFieldErr || data.error || "Unable to complete checkout");
        await refreshCart();
        return;
      }

      if (paymentMethod === "SSLCOMMERZ") {
        window.location.href = data.redirectUrl;
        return;
      }

      await refreshCart();
      router.push(data.redirectUrl);
    } catch {
      setError("Network error while placing order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Your bag is empty"
          description="Add products to your shopping bag before checking out."
          action={
            <Link
              href="/search"
              className="inline-flex items-center rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b]"
            >
              Shop Catalog
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Fast Bangladesh delivery with Cash on Delivery or SSLCommerz (bKash, Nagad, Cards)
          </p>
        </div>
        {!userProfile ? (
          <Link
            href="/login?next=/checkout"
            className="text-xs font-medium text-[#7c2d4a] hover:underline"
          >
            Have an account? Sign in
          </Link>
        ) : null}
      </div>

      {error ? (
        <div className="mb-6">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {savedAddresses.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Saved Addresses</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="rounded-lg border border-stone-200 p-3 text-left text-xs hover:border-[#7c2d4a] hover:bg-rose-50/30 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-zinc-900">
                      <MapPin className="h-3.5 w-3.5 text-[#7c2d4a]" />
                      {addr.label || addr.district}
                    </div>
                    <p className="mt-1 text-zinc-700">
                      {addr.recipientName} · {addr.phone}
                    </p>
                    <p className="mt-0.5 text-zinc-500 line-clamp-1">
                      {addr.streetAddress}, {addr.area}
                    </p>
                  </button>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Contact & Delivery Address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="co-name" required>
                    Full Name
                  </FieldLabel>
                  <Input
                    id="co-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ayesha Rahman"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="co-phone" required>
                    Bangladesh Mobile
                  </FieldLabel>
                  <Input
                    id="co-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="co-email">Email (Optional)</FieldLabel>
                <Input
                  id="co-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="For order updates"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="co-division" required>
                    Division
                  </FieldLabel>
                  <Select
                    id="co-division"
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                  >
                    {BD_DIVISIONS.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="co-district" required>
                    District
                  </FieldLabel>
                  <Input
                    id="co-district"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Dhaka"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="co-area" required>
                    Area / Thana
                  </FieldLabel>
                  <Input
                    id="co-area"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Dhanmondi / Banani"
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="co-street" required>
                  Street / House / Flat
                </FieldLabel>
                <Input
                  id="co-street"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="House 14, Road 6, Apt 4B"
                />
              </div>

              <div>
                <FieldLabel htmlFor="co-notes">
                  Delivery Note (Optional)
                </FieldLabel>
                <Textarea
                  id="co-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call before arriving, gate instructions, etc."
                />
              </div>

              {userProfile ? (
                <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
                  />
                  Save this address to my account
                </label>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Zone</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {zones.map((zone) => {
                const selected = selectedZone?.id === zone.id;
                const fee = calculateShippingFeePaisa(
                  cart.subtotalPaisa,
                  zone
                );
                return (
                  <label
                    key={zone.id}
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 transition-colors ${
                      selected
                        ? "border-[#7c2d4a] bg-rose-50/40"
                        : "border-stone-200 hover:border-stone-300"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="shippingZone"
                        checked={selected}
                        onChange={() => setShippingZoneId(zone.id)}
                        className="mt-1 accent-[#7c2d4a]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {zone.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {zone.estimatedDays}
                        </p>
                        {zone.freeOverPaisa ? (
                          <p className="mt-1 text-[11px] text-emerald-700">
                            Free over {formatBdt(zone.freeOverPaisa)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-zinc-900">
                      {fee === 0 ? "Free" : formatBdt(fee)}
                    </span>
                  </label>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  paymentMethod === "COD"
                    ? "border-[#7c2d4a] bg-rose-50/40"
                    : "border-stone-200 hover:border-stone-300"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-1 accent-[#7c2d4a]"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                    <Banknote className="h-4 w-4 text-[#7c2d4a]" />
                    Cash on Delivery
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    Pay in cash when your parcel arrives
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  paymentMethod === "SSLCOMMERZ"
                    ? "border-[#7c2d4a] bg-rose-50/40"
                    : "border-stone-200 hover:border-stone-300"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "SSLCOMMERZ"}
                  onChange={() => setPaymentMethod("SSLCOMMERZ")}
                  className="mt-1 accent-[#7c2d4a]"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                    <CreditCard className="h-4 w-4 text-[#7c2d4a]" />
                    bKash / Nagad / Card
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    Instant verified checkout via SSLCommerz
                  </p>
                </div>
              </label>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary Column */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-stone-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900">
              Order Summary ({cart.itemCount} items)
            </h2>

            <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto">
              {cart.items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-start justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">
                      {item.productName}
                    </p>
                    <p className="text-zinc-500">
                      {item.variantLabel} × {item.qty}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-zinc-900">
                    {formatBdt(item.lineTotalPaisa)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-stone-200 pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-600">Subtotal</span>
                <span className="tabular-nums text-zinc-900">
                  {formatBdt(cart.subtotalPaisa)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">
                  Delivery ({selectedZone?.name ?? "Standard"})
                </span>
                <span className="tabular-nums text-zinc-900">
                  {shippingFeePaisa === 0 ? "Free" : formatBdt(shippingFeePaisa)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2.5 text-base font-semibold text-zinc-900">
                <span>Total</span>
                <span className="tabular-nums">{formatBdt(totalPaisa)}</span>
              </div>
            </div>

            {cart.hasStockIssues ? (
              <Alert variant="warning">
                Some items in your bag are unavailable or exceed stock.{" "}
                <Link href="/cart" className="underline font-medium">
                  Review bag
                </Link>
              </Alert>
            ) : null}

            <Button
              type="submit"
              loading={submitting}
              disabled={cart.hasStockIssues || !selectedZone}
              className="w-full py-2.5"
            >
              {paymentMethod === "SSLCOMMERZ"
                ? `Pay ${formatBdt(totalPaisa)} Online`
                : `Place COD Order (${formatBdt(totalPaisa)})`}
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Server-verified inventory & BDT pricing
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
