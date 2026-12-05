import {
  AlertTriangle,
  Banknote,
  CalendarClock,
  FolderTree,
  Package,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminDashboardOverview } from "@/features/catalog/services/product-service";
import { formatBdt } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const overview = await getAdminDashboardOverview();

  const kpis = [
    {
      label: "Orders Today",
      value: overview.counts.ordersToday,
      sub: `${overview.counts.pendingConfirmationCount} awaiting COD confirmation`,
      icon: <ShoppingBag className="h-4 w-4 text-[#7c2d4a]" />,
    },
    {
      label: "COD vs Online Revenue",
      value: formatBdt(
        overview.counts.codTotalPaisa + overview.counts.onlinePaidPaisa
      ),
      sub: `COD ${formatBdt(overview.counts.codTotalPaisa)} · Online ${formatBdt(overview.counts.onlinePaidPaisa)}`,
      icon: <Banknote className="h-4 w-4 text-emerald-700" />,
    },
    {
      label: "Active Products",
      value: overview.counts.activeProducts,
      sub: `${overview.counts.totalCategories} categories · ${overview.counts.totalAttributes} attrs`,
      icon: <Package className="h-4 w-4 text-stone-600" />,
    },
    {
      label: "Inventory Alerts",
      value:
        overview.counts.lowStockCount + overview.counts.expiringSoonCount,
      sub: `${overview.counts.lowStockCount} low-stock · ${overview.counts.expiringSoonCount} expiring (60d)`,
      icon:
        overview.counts.expiringSoonCount > 0 ? (
          <CalendarClock className="h-4 w-4 text-red-600" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-amber-600" />
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Store Overview
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Monitor catalog readiness, low-stock variants, and batch expiry dates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/categories"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <FolderTree className="h-3.5 w-3.5" />
            Manage Categories
          </Link>
          <Link
            href="/admin/attributes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Manage Attributes
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c2d4a] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#65223b] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            New Product
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {kpi.label}
                </span>
                {kpi.icon}
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-stone-900">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-stone-500">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Operational Alert Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Low-Stock Alerts</CardTitle>
            <CardDescription>
              Active SKUs at or below their configured stock threshold
            </CardDescription>
          </CardHeader>
          <CardContent>
            {overview.lowStockVariants.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">
                All active variants are above their low-stock threshold.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500">
                      <th className="pb-2 font-medium">Product / SKU</th>
                      <th className="pb-2 font-medium text-right">Stock</th>
                      <th className="pb-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {overview.lowStockVariants.map((item) => (
                      <tr key={item.variantId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-stone-900">
                            {item.productName}
                          </p>
                          <p className="font-mono text-[11px] text-stone-500">
                            {item.sku}
                          </p>
                        </td>
                        <td className="py-2.5 text-right tabular-nums">
                          <Badge
                            variant={
                              item.stockQty === 0 ? "danger" : "warning"
                            }
                          >
                            {item.stockQty} / {item.lowStockThreshold}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <Link
                            href={`/admin/products/${item.productId}`}
                            className="font-medium text-[#7c2d4a] hover:underline"
                          >
                            Restock
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expiring-Soon & Expired Batches</CardTitle>
            <CardDescription>
              Active beauty and multivitamin variants expiring within 60 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {overview.expiringSoonVariants.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">
                No active batches expire within the next 60 days.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500">
                      <th className="pb-2 font-medium">Product / Batch</th>
                      <th className="pb-2 font-medium">Expiry</th>
                      <th className="pb-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {overview.expiringSoonVariants.map((item) => (
                      <tr key={item.variantId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-stone-900">
                            {item.productName}
                          </p>
                          <p className="font-mono text-[11px] text-stone-500">
                            {item.sku}
                            {item.batchNumber ? ` · Batch ${item.batchNumber}` : ""}
                          </p>
                        </td>
                        <td className="py-2.5 tabular-nums">
                          <Badge
                            variant={item.isExpired ? "danger" : "warning"}
                          >
                            {item.expiryDate}
                            {item.isExpired ? " (Expired)" : ""}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <Link
                            href={`/admin/products/${item.productId}`}
                            className="font-medium text-[#7c2d4a] hover:underline"
                          >
                            Update
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
