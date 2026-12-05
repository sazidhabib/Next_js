"use client";

import { Plus, Trash2, Truck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldLabel, Input } from "@/components/ui/input";
import type { ShippingZoneRecord } from "@/features/shipping/services/shipping-service";
import { formatBdt } from "@/lib/format";

export function ShippingZonesStudio({
  initialZones,
}: {
  initialZones: ShippingZoneRecord[];
}) {
  const [zones, setZones] = useState<ShippingZoneRecord[]>(initialZones);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [feeBdt, setFeeBdt] = useState("70");
  const [freeOverBdt, setFreeOverBdt] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("1–2 business days");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function refreshZones() {
    const res = await fetch("/api/admin/shipping");
    const data = (await res.json()) as { zones?: ShippingZoneRecord[] };
    if (res.ok && data.zones) {
      setZones(data.zones);
    }
  }

  function resetForm() {
    setEditingId(null);
    setCode("");
    setName("");
    setFeeBdt("70");
    setFreeOverBdt("");
    setEstimatedDays("1–2 business days");
    setSortOrder("0");
    setIsActive(true);
    setError(null);
  }

  function startEdit(zone: ShippingZoneRecord) {
    setEditingId(zone.id);
    setCode(zone.code);
    setName(zone.name);
    setFeeBdt(String(Math.round(zone.feePaisa / 100)));
    setFreeOverBdt(
      zone.freeOverPaisa ? String(Math.round(zone.freeOverPaisa / 100)) : ""
    );
    setEstimatedDays(zone.estimatedDays);
    setSortOrder(String(zone.sortOrder));
    setIsActive(zone.isActive);
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const feePaisa = Math.round((Number(feeBdt) || 0) * 100);
      const freeOverPaisa = freeOverBdt.trim()
        ? Math.round(Number(freeOverBdt.trim()) * 100)
        : null;

      const res = await fetch(
        editingId ? `/api/admin/shipping/${editingId}` : "/api/admin/shipping",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(editingId ? {} : { code }),
            name,
            feePaisa,
            freeOverPaisa,
            estimatedDays,
            sortOrder: Number(sortOrder) || 0,
            isActive,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to save shipping zone");
        return;
      }

      await refreshZones();
      setSuccess(editingId ? "Shipping zone updated." : "Shipping zone created.");
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, zoneName: string) {
    if (!window.confirm(`Delete shipping zone "${zoneName}"?`)) {
      return;
    }
    setError(null);
    const res = await fetch(`/api/admin/shipping/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Unable to delete shipping zone");
      return;
    }
    if (editingId === id) {
      resetForm();
    }
    await refreshZones();
    setSuccess(`Deleted "${zoneName}".`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Delivery Zones & Rates
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Configure Inside Dhaka, Outside Dhaka, and regional delivery fees and free-shipping thresholds.
          </p>
        </div>
        <Button onClick={resetForm}>
          <Plus className="h-4 w-4" />
          New Delivery Zone
        </Button>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Configured Zones</CardTitle>
            <CardDescription>
              Click any zone to update its delivery rate or free-shipping threshold
            </CardDescription>
          </CardHeader>
          <CardContent>
            {zones.length === 0 ? (
              <EmptyState
                icon={<Truck className="h-5 w-5" />}
                title="No delivery zones"
                description="Add Inside Dhaka and Outside Dhaka delivery rates."
              />
            ) : (
              <div className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                {zones.map((zone) => (
                  <div
                    key={zone.id}
                    className={`flex items-start justify-between gap-3 px-4 py-3 text-sm ${
                      editingId === zone.id ? "bg-rose-50/70" : "hover:bg-stone-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => startEdit(zone)}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-stone-900">
                          {zone.name}
                        </span>
                        <span className="font-mono text-xs text-stone-400">
                          {zone.code}
                        </span>
                        {!zone.isActive ? (
                          <Badge variant="neutral">Disabled</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-stone-600 tabular-nums">
                        Fee: {formatBdt(zone.feePaisa)} ·{" "}
                        {zone.freeOverPaisa
                          ? `Free over ${formatBdt(zone.freeOverPaisa)}`
                          : "No free threshold"}{" "}
                        · {zone.estimatedDays}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(zone.id, zone.name)}
                      aria-label={`Delete ${zone.name}`}
                      className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>
              {editingId ? "Edit Delivery Zone" : "Create Delivery Zone"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <FieldLabel htmlFor="sz-code" required>
                  Zone Code
                </FieldLabel>
                <Input
                  id="sz-code"
                  required
                  disabled={Boolean(editingId)}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="INSIDE_DHAKA"
                  className="font-mono"
                />
              </div>
              <div>
                <FieldLabel htmlFor="sz-name" required>
                  Zone Name
                </FieldLabel>
                <Input
                  id="sz-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Inside Dhaka"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="sz-fee" required>
                    Fee (BDT ৳)
                  </FieldLabel>
                  <Input
                    id="sz-fee"
                    type="number"
                    min="0"
                    required
                    value={feeBdt}
                    onChange={(e) => setFeeBdt(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="sz-free">
                    Free Over (BDT ৳)
                  </FieldLabel>
                  <Input
                    id="sz-free"
                    type="number"
                    min="1"
                    value={freeOverBdt}
                    onChange={(e) => setFreeOverBdt(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="sz-days" required>
                    Estimated Days
                  </FieldLabel>
                  <Input
                    id="sz-days"
                    required
                    value={estimatedDays}
                    onChange={(e) => setEstimatedDays(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="sz-sort">Sort Order</FieldLabel>
                  <Input
                    id="sz-sort"
                    type="number"
                    min="0"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
                />
                Available at checkout
              </label>

              <div className="flex justify-end gap-2 pt-2">
                {editingId ? (
                  <Button variant="secondary" onClick={resetForm}>
                    Cancel
                  </Button>
                ) : null}
                <Button type="submit" loading={saving}>
                  {editingId ? "Save Changes" : "Create Zone"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
