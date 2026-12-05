"use client";

import { Plus, SlidersHorizontal, Trash2 } from "lucide-react";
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
import { FieldLabel, Input, Select } from "@/components/ui/input";
import type { AttributeDefinitionSummary } from "@/features/catalog/services/attribute-service";
import { toAttributeCode } from "@/lib/slug";

export function AttributeStudio({
  initialAttributes,
}: {
  initialAttributes: AttributeDefinitionSummary[];
}) {
  const [attributes, setAttributes] =
    useState<AttributeDefinitionSummary[]>(initialAttributes);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [label, setLabel] = useState("");
  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [dataType, setDataType] = useState<
    "select" | "multi_select" | "boolean" | "number" | "text"
  >("select");
  const [optionsText, setOptionsText] = useState("");
  const [isFilterable, setIsFilterable] = useState(true);
  const [isVariantAxis, setIsVariantAxis] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function refreshAttributes() {
    const res = await fetch("/api/admin/attributes");
    const data = (await res.json()) as {
      attributes?: AttributeDefinitionSummary[];
    };
    if (res.ok && data.attributes) {
      setAttributes(data.attributes);
    }
  }

  function resetForm() {
    setEditingId(null);
    setLabel("");
    setCode("");
    setCodeTouched(false);
    setDataType("select");
    setOptionsText("");
    setIsFilterable(true);
    setIsVariantAxis(false);
    setError(null);
  }

  function startEdit(attr: AttributeDefinitionSummary) {
    setEditingId(attr.id);
    setLabel(attr.label);
    setCode(attr.code);
    setCodeTouched(true);
    setDataType(attr.dataType);
    setOptionsText((attr.optionsJson ?? []).join(", "));
    setIsFilterable(attr.isFilterable);
    setIsVariantAxis(attr.isVariantAxis);
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const parsedOptions =
      dataType === "select" || dataType === "multi_select"
        ? optionsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : null;

    try {
      const res = await fetch(
        editingId
          ? `/api/admin/attributes/${editingId}`
          : "/api/admin/attributes",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(editingId ? {} : { code }),
            label,
            dataType,
            optionsJson: parsedOptions,
            isFilterable,
            isVariantAxis,
          }),
        }
      );

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to save attribute");
        return;
      }

      await refreshAttributes();
      setSuccess(editingId ? "Attribute updated." : "Attribute created.");
      resetForm();
    } catch {
      setError("Network error while saving attribute");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, attrLabel: string) {
    if (!window.confirm(`Delete attribute "${attrLabel}"?`)) {
      return;
    }
    setError(null);
    setSuccess(null);

    const res = await fetch(`/api/admin/attributes/${id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Unable to delete attribute");
      return;
    }

    if (editingId === id) {
      resetForm();
    }
    await refreshAttributes();
    setSuccess(`Deleted "${attrLabel}".`);
  }

  const needsOptions = dataType === "select" || dataType === "multi_select";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Attribute Definitions
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Define reusable filterable attributes and variant axes shared across product categories.
          </p>
        </div>
        <Button onClick={resetForm}>
          <Plus className="h-4 w-4" />
          New Attribute
        </Button>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Defined Attributes</CardTitle>
            <CardDescription>
              Click any attribute to edit options, filtering, or variant behavior
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {attributes.length === 0 ? (
              <EmptyState
                icon={<SlidersHorizontal className="h-5 w-5" />}
                title="No attributes defined"
                description="Create attributes like Skin Type, Shade, Dosage Form, or Weight."
              />
            ) : (
              <div className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                {attributes.map((attr) => (
                  <div
                    key={attr.id}
                    className={`flex items-start justify-between gap-3 px-4 py-3 text-sm transition-colors ${
                      editingId === attr.id ? "bg-rose-50/70" : "hover:bg-stone-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => startEdit(attr)}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-stone-900">
                          {attr.label}
                        </span>
                        <span className="font-mono text-xs text-stone-400">
                          {attr.code}
                        </span>
                        <Badge variant="neutral">{attr.dataType}</Badge>
                        {attr.isFilterable ? (
                          <Badge variant="success">Filterable</Badge>
                        ) : null}
                        {attr.isVariantAxis ? (
                          <Badge variant="warning">Variant Axis</Badge>
                        ) : null}
                      </div>
                      {attr.optionsJson && attr.optionsJson.length > 0 ? (
                        <p className="mt-1 text-xs text-stone-600">
                          Options: {attr.optionsJson.join(", ")}
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-stone-400">
                        Used in {attr.categoryCount} categories ·{" "}
                        {attr.productValueCount} product values
                      </p>
                    </button>

                    <button
                      type="button"
                      title="Delete attribute"
                      onClick={() => handleDelete(attr.id, attr.label)}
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
              {editingId ? "Edit Attribute" : "Create Attribute"}
            </CardTitle>
            <CardDescription>
              {editingId
                ? "Update display label, allowed options, or filter settings"
                : "Add a reusable attribute for any current or future category"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <FieldLabel htmlFor="attr-label" required>
                  Display Label
                </FieldLabel>
                <Input
                  id="attr-label"
                  required
                  value={label}
                  onChange={(e) => {
                    const nextLabel = e.target.value;
                    setLabel(nextLabel);
                    if (!editingId && !codeTouched) {
                      setCode(toAttributeCode(nextLabel));
                    }
                  }}
                  placeholder="e.g., Organic Certified"
                />
              </div>

              <div>
                <FieldLabel htmlFor="attr-code" required>
                  Attribute Code
                </FieldLabel>
                <Input
                  id="attr-code"
                  required
                  disabled={Boolean(editingId)}
                  value={code}
                  onChange={(e) => {
                    setCodeTouched(true);
                    setCode(e.target.value);
                  }}
                  placeholder="organic_certified"
                  className="font-mono"
                />
              </div>

              <div>
                <FieldLabel htmlFor="attr-type" required>
                  Data Type
                </FieldLabel>
                <Select
                  id="attr-type"
                  value={dataType}
                  onChange={(e) =>
                    setDataType(
                      e.target.value as
                        | "select"
                        | "multi_select"
                        | "boolean"
                        | "number"
                        | "text"
                    )
                  }
                >
                  <option value="select">Single Select</option>
                  <option value="multi_select">Multi Select</option>
                  <option value="boolean">Yes / No (Boolean)</option>
                  <option value="number">Number</option>
                  <option value="text">Free Text</option>
                </Select>
              </div>

              {needsOptions ? (
                <div>
                  <FieldLabel htmlFor="attr-options" required>
                    Allowed Options (comma-separated)
                  </FieldLabel>
                  <Input
                    id="attr-options"
                    required
                    value={optionsText}
                    onChange={(e) => setOptionsText(e.target.value)}
                    placeholder="250g, 500g, 1kg"
                  />
                </div>
              ) : null}

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFilterable}
                    onChange={(e) => setIsFilterable(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
                  />
                  Show in storefront filter sidebar
                </label>

                <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVariantAxis}
                    onChange={(e) => setIsVariantAxis(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
                  />
                  Use as product variant axis (e.g., Shade, Size, Pack Count)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                {editingId ? (
                  <Button variant="secondary" onClick={resetForm}>
                    Cancel
                  </Button>
                ) : null}
                <Button type="submit" loading={saving}>
                  {editingId ? "Save Changes" : "Create Attribute"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
