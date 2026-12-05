import { describe, expect, it } from "vitest";
import {
  type AttributeDefinitionRecord,
  buildCategoryTree,
  type CategoryAttributeAssignment,
  type CategoryRecord,
  resolveEffectiveAttributes,
  validateAttributeValues,
  wouldCreateCategoryCycle,
} from "@/features/catalog/services/category-logic";

const categoriesFixture: CategoryRecord[] = [
  {
    id: "cat-beauty",
    parentId: null,
    slug: "beauty",
    name: "Beauty",
    description: null,
    bannerImage: null,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "cat-skincare",
    parentId: "cat-beauty",
    slug: "skincare",
    name: "Skincare",
    description: null,
    bannerImage: null,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "cat-serums",
    parentId: "cat-skincare",
    slug: "serums",
    name: "Serums",
    description: null,
    bannerImage: null,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "cat-wellness",
    parentId: null,
    slug: "wellness",
    name: "Wellness",
    description: null,
    bannerImage: null,
    sortOrder: 2,
    isActive: true,
  },
];

const attributeDefsFixture: AttributeDefinitionRecord[] = [
  {
    id: "attr-skin-type",
    code: "skin_type",
    label: "Skin Type",
    dataType: "multi_select",
    optionsJson: ["Dry", "Oily", "Combination", "Sensitive"],
    isFilterable: true,
    isVariantAxis: false,
  },
  {
    id: "attr-paraben-free",
    code: "paraben_free",
    label: "Paraben Free",
    dataType: "boolean",
    optionsJson: null,
    isFilterable: true,
    isVariantAxis: false,
  },
  {
    id: "attr-concern",
    code: "concern",
    label: "Primary Concern",
    dataType: "select",
    optionsJson: ["Brightening", "Hydration", "Acne"],
    isFilterable: true,
    isVariantAxis: false,
  },
  {
    id: "attr-spf",
    code: "spf_level",
    label: "SPF Level",
    dataType: "number",
    optionsJson: null,
    isFilterable: true,
    isVariantAxis: false,
  },
  {
    id: "attr-volume",
    code: "volume_ml",
    label: "Volume",
    dataType: "select",
    optionsJson: ["30 ml", "50 ml"],
    isFilterable: true,
    isVariantAxis: true,
  },
];

const assignmentsFixture: CategoryAttributeAssignment[] = [
  {
    categoryId: "cat-beauty",
    attributeId: "attr-skin-type",
    isRequired: false,
    sortOrder: 1,
  },
  {
    categoryId: "cat-beauty",
    attributeId: "attr-paraben-free",
    isRequired: false,
    sortOrder: 2,
  },
  {
    categoryId: "cat-skincare",
    attributeId: "attr-concern",
    isRequired: false,
    sortOrder: 3,
  },
  {
    categoryId: "cat-serums",
    attributeId: "attr-concern",
    isRequired: true, // overrides parent optional setting
    sortOrder: 0, // overrides parent sort order
  },
  {
    categoryId: "cat-serums",
    attributeId: "attr-spf",
    isRequired: false,
    sortOrder: 4,
  },
  {
    categoryId: "cat-serums",
    attributeId: "attr-volume",
    isRequired: true,
    sortOrder: 5,
  },
];

describe("buildCategoryTree", () => {
  it("builds nested parent-child hierarchy sorted by sortOrder and name", () => {
    const tree = buildCategoryTree(categoriesFixture);

    expect(tree).toHaveLength(2);
    expect(tree[0].id).toBe("cat-beauty");
    expect(tree[0].depth).toBe(0);
    expect(tree[0].children[0].id).toBe("cat-skincare");
    expect(tree[0].children[0].depth).toBe(1);
    expect(tree[0].children[0].children[0].id).toBe("cat-serums");
    expect(tree[0].children[0].children[0].depth).toBe(2);
    expect(tree[1].id).toBe("cat-wellness");
  });
});

describe("wouldCreateCategoryCycle", () => {
  it("detects self-parenting and descendant cycles while allowing valid moves", () => {
    expect(
      wouldCreateCategoryCycle("cat-beauty", "cat-beauty", categoriesFixture)
    ).toBe(true);
    expect(
      wouldCreateCategoryCycle("cat-beauty", "cat-skincare", categoriesFixture)
    ).toBe(true);
    expect(
      wouldCreateCategoryCycle("cat-beauty", "cat-serums", categoriesFixture)
    ).toBe(true);

    expect(
      wouldCreateCategoryCycle("cat-serums", "cat-wellness", categoriesFixture)
    ).toBe(false);
    expect(
      wouldCreateCategoryCycle("cat-serums", null, categoriesFixture)
    ).toBe(false);
  });
});

describe("resolveEffectiveAttributes", () => {
  it("inherits ancestor attributes across 3 levels and applies child overrides", () => {
    const resolved = resolveEffectiveAttributes(
      "cat-serums",
      categoriesFixture,
      assignmentsFixture,
      attributeDefsFixture
    );

    expect(resolved.map((r) => r.attribute.code)).toEqual([
      "concern",
      "skin_type",
      "paraben_free",
      "spf_level",
      "volume_ml",
    ]);

    const concern = resolved.find((r) => r.attribute.code === "concern");
    expect(concern?.isRequired).toBe(true);
    expect(concern?.isInherited).toBe(false);
    expect(concern?.sortOrder).toBe(0);

    const skinType = resolved.find((r) => r.attribute.code === "skin_type");
    expect(skinType?.isInherited).toBe(true);
    expect(skinType?.inheritedFromCategoryName).toBe("Beauty");
  });
});

describe("validateAttributeValues", () => {
  const effective = resolveEffectiveAttributes(
    "cat-serums",
    categoriesFixture,
    assignmentsFixture,
    attributeDefsFixture
  );

  it("normalizes valid product-level attribute values and skips variant axes", () => {
    const result = validateAttributeValues(effective, [
      { attributeId: "attr-concern", values: ["Brightening"] },
      { attributeId: "attr-skin-type", values: ["Dry", "Sensitive", "Dry"] },
      { attributeId: "attr-paraben-free", values: ["true"] },
      { attributeId: "attr-spf", values: ["30"] },
    ]);

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalizedRows).toEqual([
        { attributeId: "attr-concern", value: "Brightening" },
        { attributeId: "attr-skin-type", value: "Dry" },
        { attributeId: "attr-skin-type", value: "Sensitive" },
        { attributeId: "attr-paraben-free", value: "true" },
        { attributeId: "attr-spf", value: "30" },
      ]);
    }
  });

  it("rejects missing required attributes and invalid option/type values", () => {
    const result = validateAttributeValues(effective, [
      { attributeId: "attr-skin-type", values: ["UnknownType"] },
      { attributeId: "attr-paraben-free", values: ["maybe"] },
      { attributeId: "attr-spf", values: ["not-a-number"] },
    ]);

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.concern).toContain("required");
      expect(result.errors.skin_type).toContain("UnknownType");
      expect(result.errors.paraben_free).toContain("true or false");
      expect(result.errors.spf_level).toContain("valid number");
    }
  });
});
