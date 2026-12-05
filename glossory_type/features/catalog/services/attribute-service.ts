import { asc, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributeDefinitions,
  categoryAttributes,
  productAttributeValues,
} from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/api-error";
import type {
  CreateAttributeInput,
  UpdateAttributeInput,
} from "../types/schemas";
import type { AttributeDefinitionRecord } from "./category-logic";

export interface AttributeDefinitionSummary extends AttributeDefinitionRecord {
  categoryCount: number;
  productValueCount: number;
}

export async function listAttributeDefinitions(): Promise<
  AttributeDefinitionSummary[]
> {
  const db = getDb();

  const [defs, catCounts, prodCounts] = await Promise.all([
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
      .from(attributeDefinitions)
      .orderBy(asc(attributeDefinitions.label)),
    db
      .select({
        attributeId: categoryAttributes.attributeId,
        total: count(),
      })
      .from(categoryAttributes)
      .groupBy(categoryAttributes.attributeId),
    db
      .select({
        attributeId: productAttributeValues.attributeId,
        total: count(),
      })
      .from(productAttributeValues)
      .groupBy(productAttributeValues.attributeId),
  ]);

  const catMap = new Map(
    catCounts.map((row) => [row.attributeId, Number(row.total)])
  );
  const prodMap = new Map(
    prodCounts.map((row) => [row.attributeId, Number(row.total)])
  );

  return defs.map((def) => ({
    ...def,
    categoryCount: catMap.get(def.id) ?? 0,
    productValueCount: prodMap.get(def.id) ?? 0,
  }));
}

export async function createAttributeDefinition(
  input: CreateAttributeInput
): Promise<AttributeDefinitionRecord> {
  const db = getDb();

  const [created] = await db
    .insert(attributeDefinitions)
    .values({
      code: input.code,
      label: input.label,
      dataType: input.dataType,
      optionsJson: input.optionsJson,
      isFilterable: input.isFilterable,
      isVariantAxis: input.isVariantAxis,
    })
    .returning({
      id: attributeDefinitions.id,
      code: attributeDefinitions.code,
      label: attributeDefinitions.label,
      dataType: attributeDefinitions.dataType,
      optionsJson: attributeDefinitions.optionsJson,
      isFilterable: attributeDefinitions.isFilterable,
      isVariantAxis: attributeDefinitions.isVariantAxis,
    });

  return created;
}

export async function updateAttributeDefinition(
  id: string,
  input: UpdateAttributeInput
): Promise<AttributeDefinitionRecord> {
  const db = getDb();

  const existingRows = await db
    .select({
      id: attributeDefinitions.id,
      dataType: attributeDefinitions.dataType,
      optionsJson: attributeDefinitions.optionsJson,
    })
    .from(attributeDefinitions)
    .where(eq(attributeDefinitions.id, id))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new NotFoundError("Attribute definition not found");
  }

  const effectiveType = input.dataType ?? existing.dataType;
  const rawOptions =
    input.optionsJson !== undefined ? input.optionsJson : existing.optionsJson;

  let normalizedOptions: string[] | null = null;
  if (effectiveType === "select" || effectiveType === "multi_select") {
    normalizedOptions = Array.from(
      new Set(
        (rawOptions ?? []).map((opt) => opt.trim()).filter((opt) => opt.length > 0)
      )
    );
    if (normalizedOptions.length === 0) {
      throw new ValidationError(
        "Select and multi-select attributes require at least one option"
      );
    }
  }

  const updateData: Partial<typeof attributeDefinitions.$inferInsert> = {
    optionsJson: normalizedOptions,
  };

  if (input.label !== undefined) updateData.label = input.label;
  if (input.dataType !== undefined) updateData.dataType = input.dataType;
  if (input.isFilterable !== undefined)
    updateData.isFilterable = input.isFilterable;
  if (input.isVariantAxis !== undefined)
    updateData.isVariantAxis = input.isVariantAxis;

  const [updated] = await db
    .update(attributeDefinitions)
    .set(updateData)
    .where(eq(attributeDefinitions.id, id))
    .returning({
      id: attributeDefinitions.id,
      code: attributeDefinitions.code,
      label: attributeDefinitions.label,
      dataType: attributeDefinitions.dataType,
      optionsJson: attributeDefinitions.optionsJson,
      isFilterable: attributeDefinitions.isFilterable,
      isVariantAxis: attributeDefinitions.isVariantAxis,
    });

  return updated;
}

export async function deleteAttributeDefinition(id: string): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: attributeDefinitions.id })
    .from(attributeDefinitions)
    .where(eq(attributeDefinitions.id, id))
    .limit(1);

  if (!existing[0]) {
    throw new NotFoundError("Attribute definition not found");
  }

  await db.delete(attributeDefinitions).where(eq(attributeDefinitions.id, id));
}
