"use client";

import { Package, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import type { CategorySummary } from "@/features/catalog/services/category-service";
import type { AdminProductListItem } from "@/features/catalog/services/product-service";
import { formatBdt } from "@/lib/format";

export function ProductList({
  initialProducts,
  categories,
}: {
  initialProducts: AdminProductListItem[];
  categories: CategorySummary[];
}) {
  const [products, setProducts] =
    useState<AdminProductListItem[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "DRAFT" | "ARCHIVED"
  >("ALL");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) {
        return false;
      }
      if (categoryFilter && p.categoryId !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.slug.toLowerCase().includes(q) &&
        !(p.brandName ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete product "${name}" and all its variants?`)) {
      return;
    }
    setError(null);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Unable to delete product");
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Products
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage beauty, multivitamin, and expansion category SKUs, stock, and batch expiry.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#7c2d4a] px-4 py-2 text-sm font-medium text-white hover:bg-[#65223b] transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Product
        </Link>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}

      {/* Filter Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "ACTIVE", "DRAFT", "ARCHIVED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? "bg-[#7c2d4a] text-white"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="sm:w-48"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>

            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Product Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="No matching products"
          description="Create a new product or adjust your category and status filters."
          action={
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c2d4a] px-4 py-2 text-xs font-medium text-white hover:bg-[#65223b]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Product
            </Link>
          }
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-xs text-stone-500">
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Price (BDT)</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Earliest Expiry</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {item.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbnailUrl}
                            alt={item.name}
                            className="h-10 w-10 rounded-lg border border-stone-200 object-cover bg-stone-100"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-100 text-stone-400">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${item.id}`}
                            className="font-medium text-stone-900 hover:text-[#7c2d4a] hover:underline"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-stone-500">
                            {item.brandName ? `${item.brandName} · ` : ""}
                            {item.variantCount} variant
                            {item.variantCount === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-700">
                      {item.categoryName}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          item.status === "ACTIVE"
                            ? "success"
                            : item.status === "DRAFT"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium tabular-nums text-stone-900">
                      {item.minPricePaisa === item.maxPricePaisa
                        ? formatBdt(item.minPricePaisa)
                        : `${formatBdt(item.minPricePaisa)} – ${formatBdt(item.maxPricePaisa)}`}
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-stone-900">
                          {item.totalStockQty}
                        </span>
                        {item.hasLowStock ? (
                          <Badge variant="warning">Low</Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-stone-600">
                      {item.earliestExpiryDate ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/products/${item.id}`}
                          className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          title="Delete product"
                          onClick={() => handleDelete(item.id, item.name)}
                          className="rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
