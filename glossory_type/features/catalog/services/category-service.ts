import { and, asc, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributeDefinitions,
  categories,
  categoryAttributes,
  products,
} from "@/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/api-error";
import type {
  AssignCategoryAttributeInput,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../types/schemas";
import {
  buildCategoryTree,
  type CategoryRecord,
  type CategoryTreeNode,
  type EffectiveCategoryAttribute,
  resolveEffectiveAttributes,
  wouldCreateCategoryCycle,
} from "./category-logic";

export interface CategorySummary extends CategoryRecord {
  productCount: number;
  directAttributeCount: number;
}

export async function listCategories(): Promise<{
  flat: CategorySummary[];
  tree: CategoryTreeNode[];
}> {
  const db = getDb();

  const [allCategories, productCounts, attrCounts] = await Promise.all([
    db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        slug: categories.slug,
        name: categories.name,
        description: categories.description,
        bannerImage: categories.bannerImage,
        sortOrder: categories.sortOrder,
        isActive: categories.isActive,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({
        categoryId: products.primaryCategoryId,
        total: count(),
      })
      .from(products)
      .groupBy(products.primaryCategoryId),
    db
      .select({
        categoryId: categoryAttributes.categoryId,
        total: count(),
      })
      .from(categoryAttributes)
      .groupBy(categoryAttributes.categoryId),
  ]);

  const prodCountMap = new Map(
    productCounts.map((row) => [row.categoryId, Number(row.total)])
  );
  const attrCountMap = new Map(
    attrCounts.map((row) => [row.categoryId, Number(row.total)])
  );

  const flat: CategorySummary[] = allCategories.map((cat) => ({
    ...cat,
    productCount: prodCountMap.get(cat.id) ?? 0,
    directAttributeCount: attrCountMap.get(cat.id) ?? 0,
  }));

  const tree = buildCategoryTree(allCategories);

  return { flat, tree };
}

export async function getCategoryById(id: string): Promise<CategoryRecord> {
  const db = getDb();
  const rows = await db
    .select({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      bannerImage: categories.bannerImage,
      sortOrder: categories.sortOrder,
      isActive: categories.isActive,
    })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  if (!rows[0]) {
    throw new NotFoundError("Category not found");
  }

  return rows[0];
}

export async function createCategory(
  input: CreateCategoryInput
): Promise<CategoryRecord> {
  const db = getDb();

  if (input.parentId) {
    const parentRows = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.parentId))
      .limit(1);
    if (!parentRows[0]) {
      throw new ValidationError("Parent category does not exist");
    }
  }

  const [created] = await db
    .insert(categories)
    .values({
      name: input.name,
      slug: input.slug,
      parentId: input.parentId,
      description: input.description,
      bannerImage: input.bannerImage,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    })
    .returning({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      bannerImage: categories.bannerImage,
      sortOrder: categories.sortOrder,
      isActive: categories.isActive,
    });

  return created;
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput
): Promise<CategoryRecord> {
  const db = getDb();
  const existingRows = await db
    .select({
      id: categories.id,
      parentId: categories.parentId,
    })
    .from(categories);

  if (!existingRows.some((row) => row.id === id)) {
    throw new NotFoundError("Category not found");
  }

  if (input.parentId !== undefined) {
    if (
      input.parentId !== null &&
      !existingRows.some((row) => row.id === input.parentId)
    ) {
      throw new ValidationError("Parent category does not exist");
    }
    if (wouldCreateCategoryCycle(id, input.parentId, existingRows)) {
      throw new ValidationError(
        "Cannot assign a category as its own parent or descendant"
      );
    }
  }

  const updateData: Partial<typeof categories.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.slug !== undefined) updateData.slug = input.slug;
  if (input.parentId !== undefined) updateData.parentId = input.parentId;
  if (input.description !== undefined)
    updateData.description = input.description;
  if (input.bannerImage !== undefined)
    updateData.bannerImage = input.bannerImage;
  if (input.sortOrder !== undefined) updateData.sortOrder = input.sortOrder;
  if (input.isActive !== undefined) updateData.isActive = input.isActive;

  const [updated] = await db
    .update(categories)
    .set(updateData)
    .where(eq(categories.id, id))
    .returning({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      bannerImage: categories.bannerImage,
      sortOrder: categories.sortOrder,
      isActive: categories.isActive,
    });

  return updated;
}

export async function deleteCategory(id: string): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  if (!existing[0]) {
    throw new NotFoundError("Category not found");
  }

  const [productCountRow] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.primaryCategoryId, id));

  if (Number(productCountRow?.total ?? 0) > 0) {
    throw new ConflictError(
      "Cannot delete a category that still contains products"
    );
  }

  const [childCountRow] = await db
    .select({ total: count() })
    .from(categories)
    .where(eq(categories.parentId, id));

  if (Number(childCountRow?.total ?? 0) > 0) {
    throw new ConflictError(
      "Cannot delete a category while it has subcategories"
    );
  }

  await db.delete(categories).where(eq(categories.id, id));
}

export async function getEffectiveCategoryAttributes(
  categoryId: string
): Promise<EffectiveCategoryAttribute[]> {
  const db = getDb();

  const [allCategories, allCategoryAttrs, allAttributeDefs] = await Promise.all([
    db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        slug: categories.slug,
        name: categories.name,
        description: categories.description,
        bannerImage: categories.bannerImage,
        sortOrder: categories.sortOrder,
        isActive: categories.isActive,
      })
      .from(categories),
    db
      .select({
        categoryId: categoryAttributes.categoryId,
        attributeId: categoryAttributes.attributeId,
        isRequired: categoryAttributes.isRequired,
        sortOrder: categoryAttributes.sortOrder,
      })
      .from(categoryAttributes),
    db
      .select({
        id: attributeDefinitions.id,
        code: attributeDefinitions.code,
        label: attributeDefinitions.label,
        dataType: attributeDefinitions.dataType,
        optionsJson: attributeDefinitions.optionsJson,
        isFilterable: attributeDefinitions.isFilterable,
        isVariantAxis: attributeDefinitions.isVariantAxis,
      })
      .from(attributeDefinitions),
  ]);

  if (!allCategories.some((c) => c.id === categoryId)) {
    throw new NotFoundError("Category not found");
  }

  return resolveEffectiveAttributes(
    categoryId,
    allCategories,
    allCategoryAttrs,
    allAttributeDefs
  );
}

export async function assignCategoryAttribute(
  categoryId: string,
  input: AssignCategoryAttributeInput
): Promise<EffectiveCategoryAttribute[]> {
  const db = getDb();

  const [catRows, attrRows] = await Promise.all([
    db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1),
    db
      .select({ id: attributeDefinitions.id })
      .from(attributeDefinitions)
      .where(eq(attributeDefinitions.id, input.attributeId))
      .limit(1),
  ]);

  if (!catRows[0]) {
    throw new NotFoundError("Category not found");
  }
  if (!attrRows[0]) {
    throw new NotFoundError("Attribute definition not found");
  }

  await db
    .insert(categoryAttributes)
    .values({
      categoryId,
      attributeId: input.attributeId,
      isRequired: input.isRequired,
      sortOrder: input.sortOrder,
    })
    .onConflictDoUpdate({
      target: [categoryAttributes.categoryId, categoryAttributes.attributeId],
      set: {
        isRequired: input.isRequired,
        sortOrder: input.sortOrder,
      },
    });

  return getEffectiveCategoryAttributes(categoryId);
}

export async function removeCategoryAttribute(
  categoryId: string,
  attributeId: string
): Promise<EffectiveCategoryAttribute[]> {
  const db = getDb();

  await db
    .delete(categoryAttributes)
    .where(
      and(
        eq(categoryAttributes.categoryId, categoryId),
        eq(categoryAttributes.attributeId, attributeId)
      )
    );

  return getEffectiveCategoryAttributes(categoryId);
}
