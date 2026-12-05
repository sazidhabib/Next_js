"use client";

import { ArrowLeft, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from "react";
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
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import type { BrandRecord } from "@/features/catalog/services/brand-service";
import type { EffectiveCategoryAttribute } from "@/features/catalog/services/category-logic";
import type { CategorySummary } from "@/features/catalog/services/category-service";
import type { AdminProductDetail } from "@/features/catalog/services/product-service";
import { slugify } from "@/lib/slug";

interface VariantDraft {
  localId: string;
  id?: string;
  sku: string;
  priceBdt: string;
  compareAtBdt: string;
  optionValuesJson: Record<string, string>;
  stockQty: string;
  lowStockThreshold: string;
  batchNumber: string;
  expiryDate: string;
  isActive: boolean;
}

interface MediaDraft {
  key: string;
  url: string;
  alt: string;
}

interface RichSectionDraft {
  key: string;
  title: string;
  body: string;
}

function paisaToBdtInput(paisa: number | null | undefined): string {
  if (paisa === null || paisa === undefined) {
    return "";
  }
  return paisa % 100 === 0 ? String(paisa / 100) : (paisa / 100).toFixed(2);
}

function bdtInputToPaisa(value: string): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.round(num * 100);
}

function createEmptyVariant(): VariantDraft {
  return {
    localId: crypto.randomUUID(),
    sku: "",
    priceBdt: "",
    compareAtBdt: "",
    optionValuesJson: {},
    stockQty: "10",
    lowStockThreshold: "5",
    batchNumber: "",
    expiryDate: "",
    isActive: true,
  };
}

export function ProductEditor({
  mode,
  categories,
  initialBrands,
  initialProduct,
}: {
  mode: "create" | "edit";
  categories: CategorySummary[];
  initialBrands: BrandRecord[];
  initialProduct?: AdminProductDetail;
}) {
  const router = useRouter();
  const [brands, setBrands] = useState<BrandRecord[]>(initialBrands);

  // Basic Info
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProduct));
  const [primaryCategoryId, setPrimaryCategoryId] = useState(
    initialProduct?.primaryCategoryId ?? categories[0]?.id ?? ""
  );
  const [brandId, setBrandId] = useState(initialProduct?.brandId ?? "");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "ARCHIVED">(
    initialProduct?.status ?? "ACTIVE"
  );
  const [shortSummary, setShortSummary] = useState(
    initialProduct?.shortSummary ?? ""
  );

  // Quick Add Brand
  const [showNewBrand, setShowNewBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [addingBrand, setAddingBrand] = useState(false);

  // Dynamic Category Attributes
  const [effectiveAttrs, setEffectiveAttrs] = useState<
    EffectiveCategoryAttribute[]
  >(initialProduct?.effectiveAttributes ?? []);
  const [loadingAttrs, setLoadingAttrs] = useState(false);
  const [attrValuesMap, setAttrValuesMap] = useState<Record<string, string[]>>(
    () => {
      const map: Record<string, string[]> = {};
      for (const item of initialProduct?.attributeValues ?? []) {
        map[item.attributeId] = item.values;
      }
      return map;
    }
  );

  // Media
  const [media, setMedia] = useState<MediaDraft[]>(
    initialProduct?.mediaJson ?? []
  );
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState("");

  // Structured Info Tabs
  const [sections, setSections] = useState<RichSectionDraft[]>(
    initialProduct?.richSectionsJson ?? []
  );

  // Variants
  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (initialProduct && initialProduct.variants.length > 0) {
      return initialProduct.variants.map((v) => ({
        localId: v.id,
        id: v.id,
        sku: v.sku,
        priceBdt: paisaToBdtInput(v.pricePaisa),
        compareAtBdt: paisaToBdtInput(v.compareAtPaisa),
        optionValuesJson: v.optionValuesJson ?? {},
        stockQty: String(v.stockQty),
        lowStockThreshold: String(v.lowStockThreshold),
        batchNumber: v.batchNumber ?? "",
        expiryDate: v.expiryDate ?? "",
        isActive: v.isActive,
      }));
    }
    return [createEmptyVariant()];
  });

  // Submission State
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadCategoryAttributes = useCallback(async (categoryId: string) => {
    if (!categoryId) {
      setEffectiveAttrs([]);
      return;
    }
    setLoadingAttrs(true);
    try {
      const res = await fetch(`/api/admin/categories/${categoryId}/attributes`);
      const data = (await res.json()) as {
        attributes?: EffectiveCategoryAttribute[];
      };
      if (res.ok && data.attributes) {
        setEffectiveAttrs(data.attributes);
      }
    } finally {
      setLoadingAttrs(false);
    }
  }, []);

  useEffect(() => {
    if (mode !== "create" || !primaryCategoryId) {
      return;
    }

    let cancelled = false;
    fetch(`/api/admin/categories/${primaryCategoryId}/attributes`)
      .then((res) => res.json())
      .then((data: { attributes?: EffectiveCategoryAttribute[] }) => {
        if (!cancelled && data.attributes) {
          setEffectiveAttrs(data.attributes);
        }
      })
      .catch(() => {
        // Ignore transient background fetch cancellation
      });

    return () => {
      cancelled = true;
    };
  }, [mode, primaryCategoryId]);

  function handleCategoryChange(nextCategoryId: string) {
    setPrimaryCategoryId(nextCategoryId);
    void loadCategoryAttributes(nextCategoryId);
  }

  const productLevelAttrs = effectiveAttrs.filter(
    (item) => !item.attribute.isVariantAxis
  );
  const variantAxisAttrs = effectiveAttrs.filter(
    (item) => item.attribute.isVariantAxis
  );

  async function handleQuickAddBrand() {
    if (!newBrandName.trim()) {
      return;
    }
    setAddingBrand(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBrandName.trim() }),
      });
      const data = (await res.json()) as { brand?: BrandRecord; error?: string };
      if (!res.ok || !data.brand) {
        setError(data.error || "Unable to create brand");
        return;
      }
      setBrands((prev) =>
        [...prev, data.brand!].sort((a, b) => a.name.localeCompare(b.name))
      );
      setBrandId(data.brand.id);
      setNewBrandName("");
      setShowNewBrand(false);
    } finally {
      setAddingBrand(false);
    }
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setUploadingMedia(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "products");

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        media?: { key: string; url: string };
        error?: string;
      };
      if (!res.ok || !data.media) {
        setError(data.error || "Failed to upload image");
        return;
      }
      setMedia((prev) => [
        ...prev,
        {
          key: data.media!.key,
          url: data.media!.url,
          alt: name || "Product image",
        },
      ]);
    } catch {
      setError("Network error while uploading image");
    } finally {
      setUploadingMedia(false);
    }
  }

  function handleAddManualUrl() {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) {
      return;
    }
    setMedia((prev) => [
      ...prev,
      {
        key: `external/${crypto.randomUUID()}`,
        url: trimmed,
        alt: name || "Product image",
      },
    ]);
    setManualImageUrl("");
  }

  function applySectionTemplate(template: "beauty" | "multivitamin") {
    if (template === "beauty") {
      setSections([
        {
          key: "ingredients",
          title: "Key Ingredients",
          body: "",
        },
        {
          key: "how_to_use",
          title: "How to Use",
          body: "",
        },
        {
          key: "disclaimer",
          title: "Safety & Patch Test",
          body: "For external use only. Perform a 24-hour patch test before first use.",
        },
      ]);
    } else {
      setSections([
        {
          key: "supplement_facts",
          title: "Supplement Facts",
          body: "",
        },
        {
          key: "dosage",
          title: "Dosage & Usage",
          body: "",
        },
        {
          key: "disclaimer",
          title: "Wellness Disclaimer",
          body: "Dietary supplement. Not intended to diagnose, treat, cure, or prevent any disease.",
        },
      ]);
    }
  }

  function toggleMultiSelectOption(attributeId: string, option: string) {
    setAttrValuesMap((prev) => {
      const current = prev[attributeId] ?? [];
      const exists = current.includes(option);
      const next = exists
        ? current.filter((item) => item !== option)
        : [...current, option];
      return { ...prev, [attributeId]: next };
    });
  }

  function setSingleAttributeValue(attributeId: string, value: string) {
    setAttrValuesMap((prev) => ({
      ...prev,
      [attributeId]: value ? [value] : [],
    }));
  }

  function updateVariant(
    localId: string,
    patch: Partial<VariantDraft>
  ) {
    setVariants((prev) =>
      prev.map((v) => (v.localId === localId ? { ...v, ...patch } : v))
    );
  }

  function updateVariantOption(
    localId: string,
    axisCode: string,
    value: string
  ) {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.localId !== localId) {
          return v;
        }
        const nextOptions = { ...v.optionValuesJson };
        if (value.trim()) {
          nextOptions[axisCode] = value.trim();
        } else {
          delete nextOptions[axisCode];
        }
        return { ...v, optionValuesJson: nextOptions };
      })
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        name,
        slug,
        brandId: brandId || null,
        primaryCategoryId,
        status,
        shortSummary: shortSummary.trim() || null,
        mediaJson: media,
        richSectionsJson: sections
          .filter((s) => s.title.trim() && s.body.trim())
          .map((s) => ({
            key: s.key || slugify(s.title) || "section",
            title: s.title.trim(),
            body: s.body.trim(),
          })),
        attributeValues: productLevelAttrs.map((eff) => ({
          attributeId: eff.attribute.id,
          values: attrValuesMap[eff.attribute.id] ?? [],
        })),
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.trim(),
          pricePaisa: bdtInputToPaisa(v.priceBdt),
          compareAtPaisa: v.compareAtBdt.trim()
            ? bdtInputToPaisa(v.compareAtBdt)
            : null,
          optionValuesJson: v.optionValuesJson,
          stockQty: Number(v.stockQty) || 0,
          lowStockThreshold: Number(v.lowStockThreshold) || 0,
          batchNumber: v.batchNumber.trim() || null,
          expiryDate: v.expiryDate.trim() || null,
          isActive: v.isActive,
        })),
      };

      const isEdit = mode === "edit" && initialProduct;
      const res = await fetch(
        isEdit
          ? `/api/admin/products/${initialProduct.id}`
          : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await res.json()) as {
        product?: AdminProductDetail;
        error?: string;
        details?: Record<string, unknown>;
      };

      if (!res.ok) {
        const detailText = data.details
          ? ` (${JSON.stringify(data.details)})`
          : "";
        setError((data.error || "Unable to save product") + detailText);
        return;
      }

      if (!isEdit && data.product) {
        router.push(`/admin/products/${data.product.id}`);
        router.refresh();
        return;
      }

      setSuccess("Product saved.");
      router.refresh();
    } catch {
      setError("Network error while saving product");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            {mode === "edit" ? `Edit: ${name}` : "New Product"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/products"
            className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </Link>
          <Button type="submit" loading={saving}>
            {mode === "edit" ? "Save Product" : "Create Product"}
          </Button>
        </div>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Basic Details */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Core catalog identity, primary category, and brand
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="prod-name" required>
                    Product Name
                  </FieldLabel>
                  <Input
                    id="prod-name"
                    required
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      if (!slugTouched) {
                        setSlug(slugify(val));
                      }
                    }}
                    placeholder="GlowVeda Vitamin C 15% Radiance Serum"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="prod-slug" required>
                    URL Slug
                  </FieldLabel>
                  <Input
                    id="prod-slug"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="glowveda-vitamin-c-serum"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="prod-category" required>
                    Primary Category
                  </FieldLabel>
                  <Select
                    id="prod-category"
                    required
                    value={primaryCategoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <FieldLabel htmlFor="prod-brand">Brand</FieldLabel>
                    <button
                      type="button"
                      onClick={() => setShowNewBrand((v) => !v)}
                      className="mb-1.5 text-[11px] font-medium text-[#7c2d4a] hover:underline cursor-pointer"
                    >
                      + Quick Add
                    </button>
                  </div>
                  <Select
                    id="prod-brand"
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                  >
                    <option value="">No brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <FieldLabel htmlFor="prod-status">Status</FieldLabel>
                  <Select
                    id="prod-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(
                        e.target.value as "DRAFT" | "ACTIVE" | "ARCHIVED"
                      )
                    }
                  >
                    <option value="ACTIVE">Active (Live)</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </Select>
                </div>
              </div>

              {showNewBrand ? (
                <div className="flex items-end gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
                  <div className="flex-1">
                    <FieldLabel htmlFor="new-brand-name">
                      New Brand Name
                    </FieldLabel>
                    <Input
                      id="new-brand-name"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                      placeholder="e.g., DermaPure"
                    />
                  </div>
                  <Button
                    size="sm"
                    loading={addingBrand}
                    onClick={handleQuickAddBrand}
                  >
                    Add Brand
                  </Button>
                </div>
              ) : null}

              <div>
                <FieldLabel htmlFor="prod-summary">Short Summary</FieldLabel>
                <Textarea
                  id="prod-summary"
                  value={shortSummary}
                  onChange={(e) => setShortSummary(e.target.value)}
                  placeholder="Key benefits shown near the price on product pages"
                />
              </div>
            </CardContent>
          </Card>

          {/* Dynamic Category Attributes */}
          <Card>
            <CardHeader>
              <CardTitle>Category Attributes</CardTitle>
              <CardDescription>
                Rendered automatically from the selected category and its parent categories
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingAttrs ? (
                <p className="text-xs text-stone-500">
                  Loading category attributes...
                </p>
              ) : productLevelAttrs.length === 0 ? (
                <p className="text-xs text-stone-500">
                  This category has no product-level attributes assigned yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {productLevelAttrs.map(({ attribute, isRequired, isInherited, inheritedFromCategoryName }) => {
                    const currentValues = attrValuesMap[attribute.id] ?? [];

                    return (
                      <div
                        key={attribute.id}
                        className="rounded-lg border border-stone-200/80 p-3"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-medium text-stone-800">
                            {attribute.label}
                          </span>
                          {isRequired ? (
                            <Badge variant="accent">Required</Badge>
                          ) : null}
                          {isInherited ? (
                            <span className="text-[10px] text-stone-400">
                              from {inheritedFromCategoryName}
                            </span>
                          ) : null}
                        </div>

                        {attribute.dataType === "select" ? (
                          <Select
                            value={currentValues[0] ?? ""}
                            required={isRequired}
                            onChange={(e) =>
                              setSingleAttributeValue(
                                attribute.id,
                                e.target.value
                              )
                            }
                          >
                            <option value="">Select {attribute.label}</option>
                            {(attribute.optionsJson ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </Select>
                        ) : null}

                        {attribute.dataType === "multi_select" ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(attribute.optionsJson ?? []).map((opt) => {
                              const checked = currentValues.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    toggleMultiSelectOption(attribute.id, opt)
                                  }
                                  className={`rounded-full border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                    checked
                                      ? "border-[#7c2d4a] bg-rose-50 text-[#7c2d4a] font-medium"
                                      : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}

                        {attribute.dataType === "boolean" ? (
                          <Select
                            value={currentValues[0] ?? ""}
                            required={isRequired}
                            onChange={(e) =>
                              setSingleAttributeValue(
                                attribute.id,
                                e.target.value
                              )
                            }
                          >
                            <option value="">Not specified</option>
                            <option value="true">Yes</option>
                            <option value="false">No</option>
                          </Select>
                        ) : null}

                        {attribute.dataType === "number" ? (
                          <Input
                            type="number"
                            step="any"
                            required={isRequired}
                            value={currentValues[0] ?? ""}
                            onChange={(e) =>
                              setSingleAttributeValue(
                                attribute.id,
                                e.target.value
                              )
                            }
                          />
                        ) : null}

                        {attribute.dataType === "text" ? (
                          <Input
                            type="text"
                            required={isRequired}
                            value={currentValues[0] ?? ""}
                            onChange={(e) =>
                              setSingleAttributeValue(
                                attribute.id,
                                e.target.value
                              )
                            }
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Variants & Batch/Expiry Matrix */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle>Variants, Pricing & Batch Expiry</CardTitle>
                <CardDescription>
                  Every sellable SKU with BDT pricing, stock threshold, and optional expiry tracking
                </CardDescription>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setVariants((prev) => [...prev, createEmptyVariant()])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Variant
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {variants.map((variant, idx) => (
                <div
                  key={variant.localId}
                  className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Variant #{idx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={variant.isActive}
                          onChange={(e) =>
                            updateVariant(variant.localId, {
                              isActive: e.target.checked,
                            })
                          }
                          className="h-3.5 w-3.5 rounded accent-[#7c2d4a]"
                        />
                        Active
                      </label>
                      {variants.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setVariants((prev) =>
                              prev.filter((v) => v.localId !== variant.localId)
                            )
                          }
                          className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          title="Remove variant"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {variantAxisAttrs.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {variantAxisAttrs.map(({ attribute }) => (
                        <div key={attribute.id}>
                          <FieldLabel>{attribute.label}</FieldLabel>
                          {attribute.optionsJson &&
                          attribute.optionsJson.length > 0 ? (
                            <Select
                              value={
                                variant.optionValuesJson[attribute.code] ?? ""
                              }
                              onChange={(e) =>
                                updateVariantOption(
                                  variant.localId,
                                  attribute.code,
                                  e.target.value
                                )
                              }
                            >
                              <option value="">
                                Select {attribute.label}
                              </option>
                              {attribute.optionsJson.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </Select>
                          ) : (
                            <Input
                              value={
                                variant.optionValuesJson[attribute.code] ?? ""
                              }
                              onChange={(e) =>
                                updateVariantOption(
                                  variant.localId,
                                  attribute.code,
                                  e.target.value
                                )
                              }
                              placeholder={attribute.label}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <FieldLabel required>SKU</FieldLabel>
                      <Input
                        required
                        value={variant.sku}
                        onChange={(e) =>
                          updateVariant(variant.localId, { sku: e.target.value })
                        }
                        placeholder="GV-VITC-30ML"
                        className="font-mono"
                      />
                    </div>
                    <div>
                      <FieldLabel required>Price (BDT ৳)</FieldLabel>
                      <Input
                        required
                        type="number"
                        step="0.01"
                        min="1"
                        value={variant.priceBdt}
                        onChange={(e) =>
                          updateVariant(variant.localId, {
                            priceBdt: e.target.value,
                          })
                        }
                        placeholder="1150"
                      />
                    </div>
                    <div>
                      <FieldLabel>Compare-at Price (৳)</FieldLabel>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={variant.compareAtBdt}
                        onChange={(e) =>
                          updateVariant(variant.localId, {
                            compareAtBdt: e.target.value,
                          })
                        }
                        placeholder="1350"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <FieldLabel required>Stock Qty</FieldLabel>
                      <Input
                        required
                        type="number"
                        min="0"
                        value={variant.stockQty}
                        onChange={(e) =>
                          updateVariant(variant.localId, {
                            stockQty: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>Low-Stock Alert</FieldLabel>
                      <Input
                        type="number"
                        min="0"
                        value={variant.lowStockThreshold}
                        onChange={(e) =>
                          updateVariant(variant.localId, {
                            lowStockThreshold: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>Batch Number</FieldLabel>
                      <Input
                        value={variant.batchNumber}
                        onChange={(e) =>
                          updateVariant(variant.localId, {
                            batchNumber: e.target.value,
                          })
                        }
                        placeholder="GV2608A"
                      />
                    </div>
                    <div>
                      <FieldLabel>Expiry Date</FieldLabel>
                      <Input
                        type="date"
                        value={variant.expiryDate}
                        onChange={(e) =>
                          updateVariant(variant.localId, {
                            expiryDate: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Structured Info Sections */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Product Information Tabs</CardTitle>
                <CardDescription>
                  Structured sections for Ingredients, How to Use, Supplement Facts, or Disclaimers
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => applySectionTemplate("beauty")}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Beauty Template
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => applySectionTemplate("multivitamin")}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Multivitamin Template
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setSections((prev) => [
                      ...prev,
                      {
                        key: `section_${prev.length + 1}`,
                        title: "",
                        body: "",
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Tab
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {sections.length === 0 ? (
                <p className="text-xs text-stone-500">
                  No tabs yet. Use a template above or add a custom section.
                </p>
              ) : (
                sections.map((section, idx) => (
                  <div
                    key={`${section.key}-${idx}`}
                    className="rounded-lg border border-stone-200 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        value={section.title}
                        onChange={(e) => {
                          const title = e.target.value;
                          setSections((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? { ...s, title, key: slugify(title) || s.key }
                                : s
                            )
                          );
                        }}
                        placeholder="Section title (e.g., Key Ingredients)"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSections((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        title="Remove section"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <Textarea
                      value={section.body}
                      onChange={(e) => {
                        const body = e.target.value;
                        setSections((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, body } : s))
                        );
                      }}
                      placeholder="Enter ingredient list, dosage, or safety guidance..."
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Media Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Product Media</CardTitle>
              <CardDescription>
                Upload WebP, JPEG, or PNG images (max 5 MB each)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center hover:bg-stone-100/80 transition-colors">
                <Upload className="h-5 w-5 text-stone-500" />
                <span className="mt-2 text-xs font-medium text-stone-700">
                  {uploadingMedia ? "Uploading..." : "Click to upload image"}
                </span>
                <span className="mt-0.5 text-[11px] text-stone-400">
                  Stored via configured MediaAdapter (MinIO / R2 / Local)
                </span>
                <input
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  className="hidden"
                  disabled={uploadingMedia}
                  onChange={handleFileUpload}
                />
              </label>

              <div className="flex gap-2">
                <Input
                  value={manualImageUrl}
                  onChange={(e) => setManualImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleAddManualUrl}
                >
                  Add
                </Button>
              </div>

              {media.length > 0 ? (
                <div className="space-y-3">
                  {media.map((item, idx) => (
                    <div
                      key={`${item.key}-${idx}`}
                      className="flex items-start gap-3 rounded-lg border border-stone-200 p-2.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.alt || "Product preview"}
                        className="h-14 w-14 shrink-0 rounded-md border border-stone-200 object-cover bg-stone-100"
                      />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          {idx === 0 ? (
                            <Badge variant="accent">Primary</Badge>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setMedia((prev) => {
                                  const next = [...prev];
                                  const [picked] = next.splice(idx, 1);
                                  return [picked, ...next];
                                })
                              }
                              className="text-[11px] font-medium text-[#7c2d4a] hover:underline cursor-pointer"
                            >
                              Make primary
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setMedia((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="text-stone-400 hover:text-red-600 cursor-pointer"
                            title="Remove image"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <Input
                          value={item.alt}
                          onChange={(e) => {
                            const alt = e.target.value;
                            setMedia((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, alt } : m))
                            );
                          }}
                          placeholder="Alt text"
                          className="py-1 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
