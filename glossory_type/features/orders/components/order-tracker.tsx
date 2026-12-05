"use client";

import { CheckCircle2, PackageSearch, Truck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import type { PublicOrderDetail } from "@/features/orders/services/order-service";
import { formatBdt } from "@/lib/format";

const PROGRESS_STEPS = [
  { key: "PENDING_CONFIRMATION", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PACKED", label: "Packed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

export function OrderTracker({
  initialOrderNumber = "",
}: {
  initialOrderNumber?: string;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<PublicOrderDetail | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const data = (await res.json()) as {
        order?: PublicOrderDetail;
        error?: string;
      };

      if (!res.ok || !data.order) {
        setOrder(null);
        setError(data.error || "Order not found");
        return;
      }

      setOrder(data.order);
    } catch {
      setError("Network error while looking up your order");
    } finally {
      setLoading(false);
    }
  }

  const normalizedStepKey =
    order?.status === "PENDING_PAYMENT" ? "PENDING_CONFIRMATION" : order?.status;
  const activeStepIndex = PROGRESS_STEPS.findIndex(
    (s) => s.key === normalizedStepKey
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
          Track Your Order
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600">
          Enter both your Order Reference ID and the Bangladesh mobile number used at checkout.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-5">
              <FieldLabel htmlFor="track-order" required>
                Order Number
              </FieldLabel>
              <Input
                id="track-order"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="GLS-20261205-XXXXXX"
                className="font-mono"
              />
            </div>
            <div className="sm:col-span-4">
              <FieldLabel htmlFor="track-phone" required>
                Mobile Number
              </FieldLabel>
              <Input
                id="track-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
              />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" loading={loading} className="w-full">
                <PackageSearch className="h-4 w-4" />
                Track
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? <Alert variant="error">{error}</Alert> : null}

      {order ? (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="font-mono">{order.orderNumber}</CardTitle>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Placed on {new Date(order.createdAt).toLocaleString()} ·{" "}
                  {order.paymentMethod}
                </p>
              </div>
              <Badge
                variant={
                  order.status === "DELIVERED" || order.status === "CONFIRMED"
                    ? "success"
                    : order.status === "CANCELLED" || order.status === "RETURNED"
                      ? "danger"
                      : "accent"
                }
              >
                {order.status.replaceAll("_", " ")}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Visual Progression */}
              {activeStepIndex >= 0 ? (
                <div className="grid grid-cols-5 gap-2">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const reached = idx <= activeStepIndex;
                    return (
                      <div key={step.key} className="text-center">
                        <div
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold ${
                            reached
                              ? "border-[#7c2d4a] bg-[#7c2d4a] text-white"
                              : "border-stone-300 bg-white text-zinc-400"
                          }`}
                        >
                          {reached ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            idx + 1
                          )}
                        </div>
                        <p
                          className={`mt-1.5 text-[11px] font-medium ${
                            reached ? "text-zinc-900" : "text-zinc-400"
                          }`}
                        >
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {order.courierName || order.trackingCode ? (
                <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-xs">
                  <Truck className="h-4 w-4 text-[#7c2d4a]" />
                  <div>
                    <span className="font-semibold text-zinc-900">
                      {order.courierName ?? "Courier"}
                    </span>
                    {order.trackingCode ? (
                      <span className="ml-2 font-mono text-zinc-700">
                        Tracking: {order.trackingCode}
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Items */}
              <div className="divide-y divide-stone-100 border-t border-stone-200 pt-3">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">
                        {item.productName}
                      </p>
                      <p className="text-zinc-500">
                        {item.variantLabel} · Qty {item.qty}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-zinc-900">
                      {formatBdt(item.lineTotalPaisa)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200 pt-3 space-y-1 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatBdt(order.subtotalPaisa)}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Delivery ({order.shippingZoneName})</span>
                  <span className="tabular-nums">
                    {order.shippingFeePaisa === 0
                      ? "Free"
                      : formatBdt(order.shippingFeePaisa)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-sm font-semibold text-zinc-900">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatBdt(order.totalPaisa)}
                  </span>
                </div>
              </div>

              {/* Event Timeline */}
              {order.events.length > 0 ? (
                <div className="border-t border-stone-200 pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-3">
                    Order Timeline
                  </h3>
                  <ul className="space-y-2.5">
                    {order.events.map((ev) => (
                      <li
                        key={ev.id}
                        className="flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-zinc-900">
                            {ev.toStatus.replaceAll("_", " ")}
                          </span>
                          {ev.note ? (
                            <p className="text-zinc-600">{ev.note}</p>
                          ) : null}
                        </div>
                        <span className="shrink-0 tabular-nums text-zinc-400">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
