"use client";

import { ArrowLeft, Printer, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import {
  getAllowedNextStatuses,
  type OrderStatus,
} from "@/features/orders/services/order-logic";
import type { AdminOrderDetail } from "@/features/orders/services/order-service";
import { formatBdt } from "@/lib/format";

export function AdminOrderDetailView({
  initialOrder,
}: {
  initialOrder: AdminOrderDetail;
}) {
  const [order, setOrder] = useState<AdminOrderDetail>(initialOrder);
  const nextStatuses = getAllowedNextStatuses(order.status);

  const [toStatus, setToStatus] = useState<OrderStatus | "">(
    nextStatuses[0] ?? ""
  );
  const [courierName, setCourierName] = useState(order.courierName ?? "");
  const [trackingCode, setTrackingCode] = useState(order.trackingCode ?? "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [blockingPhone, setBlockingPhone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleBlockCustomerPhone() {
    if (
      !window.confirm(
        `Block ${order.customerPhone} from placing future Cash on Delivery orders?`
      )
    ) {
      return;
    }
    setBlockingPhone(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/admin/blocked-phones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: order.customerPhone,
          reason: `Blocked from order ${order.orderNumber}`,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to block phone number");
        return;
      }
      setSuccess(`Blocked ${order.customerPhone} from future COD orders.`);
    } finally {
      setBlockingPhone(false);
    }
  }

  async function handleTransition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!toStatus) {
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus,
          courierName: courierName.trim() || undefined,
          trackingCode: trackingCode.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        order?: AdminOrderDetail;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setError(data.error || "Unable to update order status");
        return;
      }

      setOrder(data.order);
      const upcoming = getAllowedNextStatuses(data.order.status);
      setToStatus(upcoming[0] ?? "");
      setNote("");
      setSuccess(`Order transitioned to ${data.order.status.replaceAll("_", " ")}.`);
    } catch {
      setError("Network error while updating order");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-mono text-2xl font-semibold text-stone-900">
              {order.orderNumber}
            </h1>
            <Badge variant="accent">{order.status.replaceAll("_", " ")}</Badge>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print Packing Slip / Invoice
        </Button>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Packing Slip / Invoice Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Order Invoice & Packing Slip</CardTitle>
                <p className="text-xs text-stone-500 mt-0.5">
                  Placed {new Date(order.createdAt).toLocaleString()} ·{" "}
                  {order.paymentMethod}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-stone-900">
                {order.orderNumber}
              </span>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-lg border border-stone-200 bg-stone-50 p-4 text-xs">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-stone-500">
                    Deliver To
                  </p>
                  <p className="mt-1 font-semibold text-stone-900">
                    {order.shippingAddress.recipientName}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-stone-700">
                      {order.shippingAddress.phone}
                    </span>
                    <button
                      type="button"
                      disabled={blockingPhone}
                      onClick={() => void handleBlockCustomerPhone()}
                      className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700 hover:bg-red-100 print:hidden cursor-pointer"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      Block Phone for COD
                    </button>
                  </div>
                  <p className="mt-1 text-stone-600">
                    {order.shippingAddress.streetAddress},{" "}
                    {order.shippingAddress.area},{" "}
                    {order.shippingAddress.district},{" "}
                    {order.shippingAddress.division}
                  </p>
                  {order.notes ? (
                    <p className="mt-1.5 text-amber-800">Note: {order.notes}</p>
                  ) : null}
                </div>

                <div>
                  <p className="font-semibold uppercase tracking-wider text-stone-500">
                    Payment & Delivery
                  </p>
                  <p className="mt-1 text-stone-800">
                    Zone: {order.shippingZoneName}
                  </p>
                  <p className="text-stone-800">
                    Payment: {order.payment?.provider ?? order.paymentMethod} (
                    {order.payment?.status ?? "INITIATED"})
                  </p>
                  {order.payment?.gatewayTxnId ? (
                    <p className="font-mono text-stone-600">
                      Txn: {order.payment.gatewayTxnId}
                    </p>
                  ) : null}
                  {order.courierName || order.trackingCode ? (
                    <p className="mt-1 text-stone-800">
                      Courier: {order.courierName ?? "—"} ·{" "}
                      <span className="font-mono">
                        {order.trackingCode ?? ""}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500">
                      <th className="pb-2 font-medium">Item</th>
                      <th className="pb-2 font-medium">SKU</th>
                      <th className="pb-2 font-medium text-right">Qty</th>
                      <th className="pb-2 font-medium text-right">Unit</th>
                      <th className="pb-2 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-stone-900">
                            {item.productName}
                          </p>
                          <p className="text-stone-500">{item.variantLabel}</p>
                        </td>
                        <td className="py-2.5 font-mono text-stone-600">
                          {item.sku}
                        </td>
                        <td className="py-2.5 text-right tabular-nums">
                          {item.qty}
                        </td>
                        <td className="py-2.5 text-right tabular-nums">
                          {formatBdt(item.unitPricePaisa)}
                        </td>
                        <td className="py-2.5 text-right font-semibold tabular-nums">
                          {formatBdt(item.lineTotalPaisa)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-stone-200 pt-3 space-y-1 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatBdt(order.subtotalPaisa)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Delivery Fee</span>
                  <span className="tabular-nums">
                    {order.shippingFeePaisa === 0
                      ? "Free"
                      : formatBdt(order.shippingFeePaisa)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-sm font-semibold text-stone-900">
                  <span>Total Payable</span>
                  <span className="tabular-nums">
                    {formatBdt(order.totalPaisa)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="print:hidden">
            <CardHeader>
              <CardTitle>Order Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-xs">
                {order.events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start justify-between gap-3 border-b border-stone-100 pb-2.5 last:border-b-0"
                  >
                    <div>
                      <span className="font-semibold text-stone-900">
                        {ev.toStatus.replaceAll("_", " ")}
                      </span>
                      {ev.note ? (
                        <p className="mt-0.5 text-stone-600">{ev.note}</p>
                      ) : null}
                    </div>
                    <span className="shrink-0 tabular-nums text-stone-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Status Transition Sidebar */}
        <div className="lg:col-span-4 print:hidden">
          <Card>
            <CardHeader>
              <CardTitle>Update Status</CardTitle>
            </CardHeader>
            <CardContent>
              {nextStatuses.length === 0 ? (
                <p className="text-xs text-stone-500">
                  This order is in a terminal state ({order.status}) with no further transitions.
                </p>
              ) : (
                <form onSubmit={handleTransition} className="space-y-4">
                  <div>
                    <FieldLabel htmlFor="next-status" required>
                      Next Status
                    </FieldLabel>
                    <Select
                      id="next-status"
                      value={toStatus}
                      onChange={(e) =>
                        setToStatus(e.target.value as OrderStatus)
                      }
                    >
                      {nextStatuses.map((s) => (
                        <option key={s} value={s}>
                          {s.replaceAll("_", " ")}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="courier-name">
                      Courier Name
                    </FieldLabel>
                    <Input
                      id="courier-name"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="Pathao / Steadfast / RedX"
                    />
                  </div>

                  <div>
                    <FieldLabel htmlFor="tracking-code">
                      Tracking Code
                    </FieldLabel>
                    <Input
                      id="tracking-code"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="TRK-123456"
                      className="font-mono"
                    />
                  </div>

                  <div>
                    <FieldLabel htmlFor="transition-note">
                      Internal / Customer Note
                    </FieldLabel>
                    <Textarea
                      id="transition-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Confirmed by phone, handed to rider, etc."
                    />
                  </div>

                  <Button type="submit" loading={saving} className="w-full">
                    Apply Status Update
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
