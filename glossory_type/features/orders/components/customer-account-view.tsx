"use client";

import { LogOut, MapPin, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { useCart } from "@/features/cart/components/cart-provider";
import type {
  CustomerAddressRecord,
  PublicOrderDetail,
} from "@/features/orders/services/order-service";
import { formatBdt } from "@/lib/format";

export function CustomerAccountView({
  user,
  initialOrders,
  initialAddresses,
}: {
  user: {
    name: string;
    email: string | null;
    phone: string | null;
    role: "CUSTOMER" | "ADMIN";
  };
  initialOrders: PublicOrderDetail[];
  initialAddresses: CustomerAddressRecord[];
}) {
  const router = useRouter();
  const { refreshCart } = useCart();

  const [addresses, setAddresses] =
    useState<CustomerAddressRecord[]>(initialAddresses);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [label, setLabel] = useState("");
  const [recipientName, setRecipientName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [division, setDivision] = useState("Dhaka");
  const [district, setDistrict] = useState("Dhaka");
  const [area, setArea] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [savingAddr, setSavingAddr] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await refreshCart();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleAddAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingAddr(true);
    setError(null);

    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          recipientName,
          phone,
          division,
          district,
          area,
          streetAddress,
          isDefault: addresses.length === 0,
        }),
      });
      const data = (await res.json()) as {
        address?: CustomerAddressRecord;
        error?: string;
      };
      if (!res.ok || !data.address) {
        setError(data.error || "Unable to save address");
        return;
      }
      setAddresses((prev) => [data.address!, ...prev]);
      setShowAddressForm(false);
      setLabel("");
      setArea("");
      setStreetAddress("");
    } finally {
      setSavingAddr(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-zinc-900">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            {[user.email, user.phone].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {user.role === "ADMIN" ? (
            <Link
              href="/admin"
              className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-stone-50"
            >
              Open Admin
            </Link>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            loading={signingOut}
            onClick={handleSignOut}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Order History */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Order History
          </h2>
          {initialOrders.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-xs text-zinc-500">
                You haven&apos;t placed any orders yet.{" "}
                <Link
                  href="/search"
                  className="font-medium text-[#7c2d4a] hover:underline"
                >
                  Browse catalog
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {initialOrders.map((order) => (
                <Card key={order.orderNumber}>
                  <CardHeader className="flex flex-row items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-mono text-sm font-semibold text-zinc-900">
                        {order.orderNumber}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                        {order.paymentMethod}
                      </p>
                    </div>
                    <Badge
                      variant={
                        order.status === "DELIVERED" ||
                        order.status === "CONFIRMED"
                          ? "success"
                          : order.status === "CANCELLED" ||
                              order.status === "RETURNED"
                            ? "danger"
                            : "accent"
                      }
                    >
                      {order.status.replaceAll("_", " ")}
                    </Badge>
                  </CardHeader>
                  <CardContent className="py-3 text-xs space-y-2">
                    <div className="text-zinc-600">
                      {order.items
                        .map((i) => `${i.qty}× ${i.productName}`)
                        .join(", ")}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-semibold tabular-nums text-zinc-900">
                        Total: {formatBdt(order.totalPaisa)}
                      </span>
                      <Link
                        href={`/track?order=${encodeURIComponent(order.orderNumber)}`}
                        className="font-medium text-[#7c2d4a] hover:underline"
                      >
                        View Status
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900">
              Saved Addresses
            </h2>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowAddressForm((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Address
            </Button>
          </div>

          {showAddressForm ? (
            <Card>
              <CardHeader>
                <CardTitle>New Delivery Address</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddAddress} className="space-y-3">
                  <div>
                    <FieldLabel>Label (Optional)</FieldLabel>
                    <Input
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Home / Office"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel required>Recipient</FieldLabel>
                      <Input
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel required>BD Phone</FieldLabel>
                      <Input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <FieldLabel required>Division</FieldLabel>
                      <Input
                        required
                        value={division}
                        onChange={(e) => setDivision(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel required>District</FieldLabel>
                      <Input
                        required
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel required>Area</FieldLabel>
                      <Input
                        required
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <FieldLabel required>Street Address</FieldLabel>
                    <Input
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAddressForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" loading={savingAddr}>
                      Save
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {addresses.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-center text-xs text-zinc-500">
                No saved addresses yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <Card key={addr.id}>
                  <CardContent className="py-4 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-zinc-900">
                        <MapPin className="h-3.5 w-3.5 text-[#7c2d4a]" />
                        {addr.label || addr.district}
                        {addr.isDefault ? (
                          <Badge variant="accent">Default</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-zinc-700">
                        {addr.recipientName} · {addr.phone}
                      </p>
                      <p className="mt-0.5 text-zinc-500">
                        {addr.streetAddress}, {addr.area}, {addr.district},{" "}
                        {addr.division}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAddress(addr.id)}
                      aria-label="Delete address"
                      className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
