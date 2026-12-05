"use client";

import { FolderTree, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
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
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import type {
  AttributeDefinitionRecord,
  CategoryTreeNode,
  EffectiveCategoryAttribute,
} from "@/features/catalog/services/category-logic";
import type { CategorySummary } from "@/features/catalog/services/category-service";
import { slugify } from "@/lib/slug";

interface CategoryStudioProps {
  initialFlat: CategorySummary[];
  initialTree: CategoryTreeNode[];
  allAttributes: AttributeDefinitionRecord[];
}

export function CategoryStudio({
  initialFlat,
  initialTree,
  allAttributes,
}: CategoryStudioProps) {
  const [flat, setFlat] = useState<CategorySummary[]>(initialFlat);
  const [tree, setTree] = useState<CategoryTreeNode[]>(initialTree);

  const [selectedId, setSelectedId] = useState<string | null>(
    initialFlat[0]?.id ?? null
  );
  const [mode, setMode] = useState<"create" | "edit">(
    initialFlat[0] ? "edit" : "create"
  );

  // Category Form State
  const [name, setName] = useState(initialFlat[0]?.name ?? "");
  const [slug, setSlug] = useState(initialFlat[0]?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialFlat[0]));
  const [parentId, setParentId] = useState(initialFlat[0]?.parentId ?? "");
  const [description, setDescription] = useState(
    initialFlat[0]?.description ?? ""
  );
  const [sortOrder, setSortOrder] = useState(
    String(initialFlat[0]?.sortOrder ?? 0)
  );
  const [isActive, setIsActive] = useState(initialFlat[0]?.isActive ?? true);

  // Effective Attributes State
  const [effectiveAttrs, setEffectiveAttrs] = useState<
    EffectiveCategoryAttribute[]
  >([]);
  const [loadingAttrs, setLoadingAttrs] = useState(false);
  const [assignAttrId, setAssignAttrId] = useState(allAttributes[0]?.id ?? "");
  const [assignRequired, setAssignRequired] = useState(false);
  const [assignSortOrder, setAssignSortOrder] = useState("0");

  // Feedback State
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadEffectiveAttributes = useCallback(async (categoryId: string) => {
    setLoadingAttrs(true);
    try {
      const res = await fetch(`/api/admin/categories/${categoryId}/attributes`);
      const data = (await res.json()) as {
        attributes?: EffectiveCategoryAttribute[];
        error?: string;
      };
      if (res.ok && data.attributes) {
        setEffectiveAttrs(data.attributes);
      }
    } finally {
      setLoadingAttrs(false);
    }
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !selectedId) {
      return;
    }

    let cancelled = false;
    fetch(`/api/admin/categories/${selectedId}/attributes`)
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
  }, [mode, selectedId]);

  async function refreshCategories(nextSelectId?: string | null) {
    const res = await fetch("/api/admin/categories");
    const data = (await res.json()) as {
      flat: CategorySummary[];
      tree: CategoryTreeNode[];
    };
    if (!res.ok) {
      return;
    }
    setFlat(data.flat);
    setTree(data.tree);

    const targetId = nextSelectId ?? selectedId;
    if (targetId) {
      const found = data.flat.find((c) => c.id === targetId);
      if (found) {
        selectForEdit(found);
      }
    }
  }

  function startCreate(defaultParentId = "") {
    setMode("create");
    setSelectedId(null);
    setEffectiveAttrs([]);
    setName("");
    setSlug("");
    setSlugTouched(false);
    setParentId(defaultParentId);
    setDescription("");
    setSortOrder("0");
    setIsActive(true);
    setError(null);
    setSuccess(null);
  }

  function selectForEdit(cat: CategorySummary) {
    setMode("edit");
    setSelectedId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setParentId(cat.parentId ?? "");
    setDescription(cat.description ?? "");
    setSortOrder(String(cat.sortOrder));
    setIsActive(cat.isActive);
    setError(null);
    setSuccess(null);
    void loadEffectiveAttributes(cat.id);
  }

  async function handleSaveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const body = {
        name,
        slug,
        parentId: parentId || null,
        description: description.trim() || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };

      const isEdit = mode === "edit" && selectedId;
      const res = await fetch(
        isEdit
          ? `/api/admin/categories/${selectedId}`
          : "/api/admin/categories",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      const data = (await res.json()) as {
        category?: CategorySummary;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Unable to save category");
        return;
      }

      const savedId = data.category?.id ?? selectedId;
      await refreshCategories(savedId);
      setSuccess(isEdit ? "Category updated." : "Category created.");
    } catch {
      setError("Network error while saving category");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(id: string, catName: string) {
    if (!window.confirm(`Delete category "${catName}"?`)) {
      return;
    }
    setError(null);
    setSuccess(null);

    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string };

    if (!res.ok) {
      setError(data.error || "Unable to delete category");
      return;
    }

    await refreshCategories(null);
    if (selectedId === id) {
      startCreate();
    }
    setSuccess(`Deleted "${catName}".`);
  }

  async function handleAssignAttribute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || !assignAttrId) {
      return;
    }
    setAssigning(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/admin/categories/${selectedId}/attributes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attributeId: assignAttrId,
            isRequired: assignRequired,
            sortOrder: Number(assignSortOrder) || 0,
          }),
        }
      );
      const data = (await res.json()) as {
        attributes?: EffectiveCategoryAttribute[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to assign attribute");
        return;
      }
      if (data.attributes) {
        setEffectiveAttrs(data.attributes);
      }
      await refreshCategories(selectedId);
      setSuccess("Attribute linked to category.");
    } finally {
      setAssigning(false);
    }
  }

  async function handleRemoveAttribute(attributeId: string) {
    if (!selectedId) {
      return;
    }
    setError(null);
    const res = await fetch(
      `/api/admin/categories/${selectedId}/attributes?attributeId=${encodeURIComponent(attributeId)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as {
      attributes?: EffectiveCategoryAttribute[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error || "Unable to remove attribute");
      return;
    }
    if (data.attributes) {
      setEffectiveAttrs(data.attributes);
    }
    await refreshCategories(selectedId);
  }

  const flatById = new Map(flat.map((c) => [c.id, c]));

  function renderTreeNodes(nodes: CategoryTreeNode[]) {
    return nodes.map((node) => {
      const summary = flatById.get(node.id);
      const isSelected = mode === "edit" && selectedId === node.id;

      return (
        <div key={node.id}>
          <div
            style={{ paddingLeft: `${12 + node.depth * 20}px` }}
            className={`group flex items-center justify-between gap-2 rounded-lg pr-2 py-2 text-sm transition-colors ${
              isSelected
                ? "bg-rose-50 text-[#7c2d4a]"
                : "hover:bg-stone-50 text-stone-800"
            }`}
          >
            <button
              type="button"
              onClick={() => summary && selectForEdit(summary)}
              className="flex-1 text-left cursor-pointer min-w-0"
            >
              <div className="flex items-center gap-2">
                <span className="truncate font-medium">{node.name}</span>
                {!node.isActive ? <Badge variant="neutral">Hidden</Badge> : null}
              </div>
              <p className="truncate text-[11px] text-stone-500">
                /{node.slug} · {summary?.productCount ?? 0} products ·{" "}
                {summary?.directAttributeCount ?? 0} attrs
              </p>
            </button>
            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
              <button
                type="button"
                title="Add subcategory"
                onClick={() => startCreate(node.id)}
                className="rounded p-1 text-stone-500 hover:bg-white hover:text-stone-900 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Delete category"
                onClick={() => handleDeleteCategory(node.id, node.name)}
                className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {node.children.length > 0 ? renderTreeNodes(node.children) : null}
        </div>
      );
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Category & Attribute Studio
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Organize nested categories and attach reusable attributes inherited by child categories.
          </p>
        </div>
        <Button onClick={() => startCreate()}>
          <Plus className="h-4 w-4" />
          New Root Category
        </Button>
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Tree */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Category Tree</CardTitle>
            <CardDescription>
              Select a category to edit details and manage attribute inheritance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {tree.length === 0 ? (
              <EmptyState
                icon={<FolderTree className="h-5 w-5" />}
                title="No categories yet"
                description="Create your first root category (e.g., Beauty or Wellness)."
              />
            ) : (
              renderTreeNodes(tree)
            )}
          </CardContent>
        </Card>

        {/* Right Form & Attributes */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>
                {mode === "edit" ? "Edit Category" : "Create Category"}
              </CardTitle>
              <CardDescription>
                {mode === "edit"
                  ? "Update category metadata, hierarchy, or visibility"
                  : "Add a new category or subcategory without code changes"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveCategory} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="cat-name" required>
                      Category Name
                    </FieldLabel>
                    <Input
                      id="cat-name"
                      required
                      value={name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        setName(nextName);
                        if (!slugTouched) {
                          setSlug(slugify(nextName));
                        }
                      }}
                      placeholder="e.g., Haircare"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="cat-slug" required>
                      URL Slug
                    </FieldLabel>
                    <Input
                      id="cat-slug"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="haircare"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="cat-parent">
                      Parent Category
                    </FieldLabel>
                    <Select
                      id="cat-parent"
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                    >
                      <option value="">None (Top-level category)</option>
                      {flat
                        .filter((c) => c.id !== selectedId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (/{c.slug})
                          </option>
                        ))}
                    </Select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="cat-sort">Sort Order</FieldLabel>
                    <Input
                      id="cat-sort"
                      type="number"
                      min={0}
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="cat-desc">Description</FieldLabel>
                  <Textarea
                    id="cat-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short category overview for shoppers"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
                  />
                  Visible on storefront
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  {mode === "edit" ? (
                    <Button
                      variant="secondary"
                      onClick={() => startCreate()}
                    >
                      Cancel Edit
                    </Button>
                  ) : null}
                  <Button type="submit" loading={saving}>
                    {mode === "edit" ? "Save Changes" : "Create Category"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {mode === "edit" && selectedId ? (
            <Card>
              <CardHeader>
                <CardTitle>Category Attributes</CardTitle>
                <CardDescription>
                  Inherited from parent categories and assigned directly to this category
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingAttrs ? (
                  <p className="text-xs text-stone-500">Loading attributes...</p>
                ) : effectiveAttrs.length === 0 ? (
                  <p className="text-xs text-stone-500">
                    No attributes linked to this category or its ancestors yet.
                  </p>
                ) : (
                  <div className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                    {effectiveAttrs.map((item) => (
                      <div
                        key={item.attribute.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-stone-900">
                              {item.attribute.label}
                            </span>
                            <span className="font-mono text-[11px] text-stone-400">
                              {item.attribute.code}
                            </span>
                            <Badge variant="neutral">
                              {item.attribute.dataType}
                            </Badge>
                            {item.isRequired ? (
                              <Badge variant="accent">Required</Badge>
                            ) : null}
                            {item.attribute.isVariantAxis ? (
                              <Badge variant="warning">Variant Axis</Badge>
                            ) : null}
                          </div>
                          {item.isInherited ? (
                            <p className="mt-0.5 text-[11px] text-stone-500">
                              Inherited from {item.inheritedFromCategoryName}
                            </p>
                          ) : null}
                        </div>

                        {!item.isInherited ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleRemoveAttribute(item.attribute.id)
                            }
                          >
                            Remove
                          </Button>
                        ) : (
                          <span className="text-[11px] text-stone-400">
                            Inherited
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {allAttributes.length > 0 ? (
                  <form
                    onSubmit={handleAssignAttribute}
                    className="grid grid-cols-1 gap-3 border-t border-stone-100 pt-4 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-6">
                      <FieldLabel htmlFor="assign-attr">
                        Assign Attribute
                      </FieldLabel>
                      <Select
                        id="assign-attr"
                        value={assignAttrId}
                        onChange={(e) => setAssignAttrId(e.target.value)}
                      >
                        {allAttributes.map((attr) => (
                          <option key={attr.id} value={attr.id}>
                            {attr.label} ({attr.code})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel htmlFor="assign-sort">Order</FieldLabel>
                      <Input
                        id="assign-sort"
                        type="number"
                        min={0}
                        value={assignSortOrder}
                        onChange={(e) => setAssignSortOrder(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center pb-2">
                      <label className="flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={assignRequired}
                          onChange={(e) => setAssignRequired(e.target.checked)}
                          className="h-4 w-4 rounded border-stone-300 accent-[#7c2d4a]"
                        />
                        Required
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <Button
                        type="submit"
                        loading={assigning}
                        className="w-full"
                      >
                        Attach
                      </Button>
                    </div>
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
