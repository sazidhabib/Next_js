"use client";

import { Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import type { OrderStatus } from "@/features/orders/services/order-logic";
import type { AdminOrderListItem } from "@/features/orders/services/order-service";
import { formatBdt } from "@/lib/format";

const STATUS_TABS: Array<"ALL" | OrderStatus> = [
  "ALL",
  "PENDING_CONFIRMATION",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

function badgeVariantForStatus(
  status: OrderStatus
): "neutral" | "success" | "warning" | "danger" | "accent" {
  switch (status) {
    case "DELIVERED":
    case "CONFIRMED":
      return "success";
    case "PENDING_CONFIRMATION":
    case "PENDING_PAYMENT":
    case "PACKED":
      return "warning";
    case "SHIPPED":
      return "accent";
    case "CANCELLED":
    case "RETURNED":
      return "danger";
  }
}

export function AdminOrdersTable({
  initialOrders,
}: {
  initialOrders: AdminOrderListItem[];
}) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [methodFilter, setMethodFilter] = useState<"ALL" | "COD" | "SSLCOMMERZ">(
    "ALL"
  );
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialOrders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) {
        return false;
      }
      if (methodFilter !== "ALL" && o.paymentMethod !== methodFilter) {
        return false;
      }
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.customerName.toLowerCase().includes(q) &&
        !o.customerPhone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [initialOrders, statusFilter, methodFilter, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Orders
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Verify Cash on Delivery orders, dispatch parcels with courier tracking, and print packing slips.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? "bg-[#7c2d4a] text-white"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {tab === "ALL" ? "All" : tab.replaceAll("_", " ")}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Select
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) =>
                setMethodFilter(e.target.value as "ALL" | "COD" | "SSLCOMMERZ")
              }
              className="sm:w-48"
            >
              <option value="ALL">All Payment Methods</option>
              <option value="COD">Cash on Delivery</option>
              <option value="SSLCOMMERZ">SSLCommerz Online</option>
            </Select>

            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, name, phone..."
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No orders found"
          description="Customer orders placed via COD or SSLCommerz will appear here."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-xs text-stone-500">
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Zone</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50/60">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono text-xs font-semibold text-stone-900 hover:text-[#7c2d4a] hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-[11px] text-stone-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-stone-900">
                        {order.customerName}
                      </p>
                      <p className="font-mono text-stone-500">
                        {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-700">
                      {order.shippingZoneName}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-700">
                      {order.paymentMethod}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={badgeVariantForStatus(order.status)}>
                        {order.status.replaceAll("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold tabular-nums text-stone-900">
                      {formatBdt(order.totalPaisa)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
