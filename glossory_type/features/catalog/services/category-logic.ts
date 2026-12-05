export interface CategoryRecord {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  description: string | null;
  bannerImage: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CategoryTreeNode extends CategoryRecord {
  depth: number;
  children: CategoryTreeNode[];
}

export interface AttributeDefinitionRecord {
  id: string;
  code: string;
  label: string;
  dataType: "select" | "multi_select" | "boolean" | "number" | "text";
  optionsJson: string[] | null;
  isFilterable: boolean;
  isVariantAxis: boolean;
}

export interface CategoryAttributeAssignment {
  categoryId: string;
  attributeId: string;
  isRequired: boolean;
  sortOrder: number;
}

export interface EffectiveCategoryAttribute {
  attribute: AttributeDefinitionRecord;
  isRequired: boolean;
  sortOrder: number;
  inheritedFromCategoryId: string;
  inheritedFromCategoryName: string;
  isInherited: boolean;
}

export interface SubmittedAttributeValue {
  attributeId: string;
  values: string[];
}

export type AttributeValidationResult =
  | {
      valid: true;
      normalizedRows: Array<{
        productId?: string;
        attributeId: string;
        value: string;
      }>;
    }
  | {
      valid: false;
      errors: Record<string, string>;
    };

function sortCategoryNodes<T extends { sortOrder: number; name: string }>(
  list: T[]
): T[] {
  return [...list].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
  );
}

/**
 * Builds a deterministic nested category tree sorted by sortOrder then name.
 */
export function buildCategoryTree(
  allCategories: CategoryRecord[]
): CategoryTreeNode[] {
  const byParent = new Map<string | null, CategoryRecord[]>();
  const knownIds = new Set(allCategories.map((c) => c.id));

  for (const cat of allCategories) {
    const parentKey =
      cat.parentId && knownIds.has(cat.parentId) ? cat.parentId : null;
    const group = byParent.get(parentKey) ?? [];
    group.push(cat);
    byParent.set(parentKey, group);
  }

  function attachChildren(
    parentId: string | null,
    depth: number,
    visited: Set<string>
  ): CategoryTreeNode[] {
    const children = sortCategoryNodes(byParent.get(parentId) ?? []);
    return children
      .filter((child) => !visited.has(child.id))
      .map((child) => {
        const nextVisited = new Set(visited);
        nextVisited.add(child.id);
        return {
          ...child,
          depth,
          children: attachChildren(child.id, depth + 1, nextVisited),
        };
      });
  }

  return attachChildren(null, 0, new Set());
}

/**
 * Returns true if setting `proposedParentId` on `categoryId` would create a cycle.
 */
export function wouldCreateCategoryCycle(
  categoryId: string,
  proposedParentId: string | null,
  allCategories: Array<{ id: string; parentId: string | null }>
): boolean {
  if (!proposedParentId) {
    return false;
  }
  if (proposedParentId === categoryId) {
    return true;
  }

  const parentMap = new Map(allCategories.map((c) => [c.id, c.parentId]));
  let cursor: string | null = proposedParentId;
  const visited = new Set<string>();

  while (cursor) {
    if (cursor === categoryId) {
      return true;
    }
    if (visited.has(cursor)) {
      return true;
    }
    visited.add(cursor);
    cursor = parentMap.get(cursor) ?? null;
  }

  return false;
}

/**
 * Walks the category ancestor chain from root -> target category and resolves
 * all effective attribute definitions. Child assignments override parent
 * `isRequired` and `sortOrder` for the same attribute.
 */
export function resolveEffectiveAttributes(
  targetCategoryId: string,
  allCategories: CategoryRecord[],
  allCategoryAttributes: CategoryAttributeAssignment[],
  allAttributeDefinitions: AttributeDefinitionRecord[]
): EffectiveCategoryAttribute[] {
  const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
  const attrDefMap = new Map(allAttributeDefinitions.map((a) => [a.id, a]));

  if (!categoryMap.has(targetCategoryId)) {
    return [];
  }

  // Build ancestor chain [root, ..., parent, targetCategory]
  const chain: CategoryRecord[] = [];
  const visited = new Set<string>();
  let current: CategoryRecord | undefined = categoryMap.get(targetCategoryId);

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId ? categoryMap.get(current.parentId) : undefined;
  }

  const merged = new Map<string, EffectiveCategoryAttribute>();

  for (const cat of chain) {
    const assignments = allCategoryAttributes
      .filter((ca) => ca.categoryId === cat.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    for (const assignment of assignments) {
      const def = attrDefMap.get(assignment.attributeId);
      if (!def) {
        continue;
      }

      merged.set(def.id, {
        attribute: def,
        isRequired: assignment.isRequired,
        sortOrder: assignment.sortOrder,
        inheritedFromCategoryId: cat.id,
        inheritedFromCategoryName: cat.name,
        isInherited: cat.id !== targetCategoryId,
      });
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.attribute.label.localeCompare(b.attribute.label)
  );
}

/**
 * Validates submitted attribute values against a category's effective attributes.
 * Variant-axis attributes are stored per-variant in `optionValuesJson`, while
 * product-level attributes (non-variant-axis) are validated and normalized here.
 */
export function validateAttributeValues(
  effectiveAttributes: EffectiveCategoryAttribute[],
  submittedValues: SubmittedAttributeValue[]
): AttributeValidationResult {
  const submittedMap = new Map<string, string[]>();
  for (const entry of submittedValues) {
    const cleaned = Array.from(
      new Set(entry.values.map((v) => v.trim()).filter((v) => v.length > 0))
    );
    submittedMap.set(entry.attributeId, cleaned);
  }

  const errors: Record<string, string> = {};
  const normalizedRows: Array<{ attributeId: string; value: string }> = [];

  for (const eff of effectiveAttributes) {
    const { attribute, isRequired } = eff;
    // Variant axes live on product_variants.option_values_json rather than product_attribute_values
    if (attribute.isVariantAxis) {
      continue;
    }

    const values = submittedMap.get(attribute.id) ?? [];

    if (values.length === 0) {
      if (isRequired) {
        errors[attribute.code] = `${attribute.label} is required`;
      }
      continue;
    }

    const allowedOptions = new Set(attribute.optionsJson ?? []);

    switch (attribute.dataType) {
      case "select": {
        if (values.length > 1) {
          errors[attribute.code] = `${attribute.label} accepts a single value`;
          break;
        }
        const chosen = values[0];
        if (!allowedOptions.has(chosen)) {
          errors[attribute.code] = `Invalid option "${chosen}" for ${attribute.label}`;
          break;
        }
        normalizedRows.push({ attributeId: attribute.id, value: chosen });
        break;
      }

      case "multi_select": {
        const invalid = values.filter((v) => !allowedOptions.has(v));
        if (invalid.length > 0) {
          errors[attribute.code] = `Invalid option(s) for ${attribute.label}: ${invalid.join(", ")}`;
          break;
        }
        for (const v of values) {
          normalizedRows.push({ attributeId: attribute.id, value: v });
        }
        break;
      }

      case "boolean": {
        if (values.length > 1) {
          errors[attribute.code] = `${attribute.label} accepts a single boolean value`;
          break;
        }
        const raw = values[0].toLowerCase();
        if (raw !== "true" && raw !== "false") {
          errors[attribute.code] = `${attribute.label} must be true or false`;
          break;
        }
        normalizedRows.push({ attributeId: attribute.id, value: raw });
        break;
      }

      case "number": {
        if (values.length > 1) {
          errors[attribute.code] = `${attribute.label} accepts a single number`;
          break;
        }
        const num = Number(values[0]);
        if (!Number.isFinite(num)) {
          errors[attribute.code] = `${attribute.label} must be a valid number`;
          break;
        }
        normalizedRows.push({ attributeId: attribute.id, value: String(num) });
        break;
      }

      case "text": {
        if (values.length > 1) {
          errors[attribute.code] = `${attribute.label} accepts a single text value`;
          break;
        }
        normalizedRows.push({ attributeId: attribute.id, value: values[0] });
        break;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, normalizedRows };
}
