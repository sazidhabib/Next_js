"use client";

import { ShieldAlert, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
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
import type { BlockedPhoneRecord } from "@/features/orders/services/blocklist-service";

export function BlockedPhonesStudio({
  initialRecords,
}: {
  initialRecords: BlockedPhoneRecord[];
}) {
  const [records, setRecords] =
    useState<BlockedPhoneRecord[]>(initialRecords);
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleBlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/admin/blocked-phones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, reason }),
      });
      const data = (await res.json()) as {
        record?: BlockedPhoneRecord;
        error?: string;
      };
      if (!res.ok || !data.record) {
        setError(data.error || "Unable to block phone number");
        return;
      }

      setRecords((prev) => [
        data.record!,
        ...prev.filter((r) => r.phone !== data.record!.phone),
      ]);
      setPhone("");
      setReason("");
      setSuccess(`Blocked ${data.record.phone} from Cash on Delivery.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleUnblock(targetPhone: string) {
    setError(null);
    setSuccess(null);
    const res = await fetch(
      `/api/admin/blocked-phones/${encodeURIComponent(targetPhone)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Unable to unblock phone number");
      return;
    }
    setRecords((prev) => prev.filter((r) => r.phone !== targetPhone));
    setSuccess(`Unblocked ${targetPhone}.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          COD Guard & Phone Blocklist
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Block repeat fake-COD phone numbers while still allowing verified online payments via SSLCommerz.
        </p>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Blocked BD Numbers ({records.length})</CardTitle>
            <CardDescription>
              Numbers listed here cannot submit Cash on Delivery orders at checkout
            </CardDescription>
          </CardHeader>
          <CardContent>
            {records.length === 0 ? (
              <EmptyState
                icon={<ShieldAlert className="h-5 w-5" />}
                title="No blocked phone numbers"
                description="Numbers blocked from COD orders will appear here."
              />
            ) : (
              <div className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                {records.map((item) => (
                  <div
                    key={item.phone}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-stone-900">
                        {item.phone}
                      </p>
                      <p className="mt-0.5 text-stone-600">
                        {item.reason ?? "Blocked by administrator"} ·{" "}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnblock(item.phone)}
                      aria-label={`Unblock ${item.phone}`}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Block a Number for COD</CardTitle>
            <CardDescription>
              Normalized automatically from +88 / 01 format
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBlock} className="space-y-4">
              <div>
                <FieldLabel htmlFor="bp-phone" required>
                  Bangladesh Mobile
                </FieldLabel>
                <Input
                  id="bp-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div>
                <FieldLabel htmlFor="bp-reason">Reason (Optional)</FieldLabel>
                <Input
                  id="bp-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Multiple refused COD parcels"
                />
              </div>
              <Button type="submit" loading={saving} className="w-full">
                Block for COD
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
