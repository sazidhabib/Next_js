import { z } from "zod";
import { ATTRIBUTE_CODE_REGEX, SLUG_REGEX, slugify } from "@/lib/slug";

const DATE_YYYY_MM_DD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SLUG_REGEX, "Slug must contain lowercase letters, numbers, and hyphens");

export const createCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Category name must be at least 2 characters")
      .max(80, "Category name must be at most 80 characters"),
    slug: z.string().trim().optional(),
    parentId: z.string().uuid("Invalid parent category ID").nullable().optional(),
    description: z
      .string()
      .trim()
      .max(500, "Description must be at most 500 characters")
      .nullable()
      .optional(),
    bannerImage: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
    isActive: z.boolean().default(true),
  })
  .transform((val) => {
    const resolvedSlug =
      val.slug && val.slug.length > 0 ? val.slug.toLowerCase() : slugify(val.name);
    return {
      ...val,
      slug: resolvedSlug,
      parentId: val.parentId ?? null,
      description: val.description && val.description.length > 0 ? val.description : null,
      bannerImage: val.bannerImage && val.bannerImage.length > 0 ? val.bannerImage : null,
    };
  })
  .refine((val) => SLUG_REGEX.test(val.slug), {
    path: ["slug"],
    message: "Slug must contain lowercase letters, numbers, and hyphens",
  });

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: slugField.optional(),
  parentId: z.string().uuid("Invalid parent category ID").nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  bannerImage: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export const attributeDataTypeSchema = z.enum([
  "select",
  "multi_select",
  "boolean",
  "number",
  "text",
]);

function normalizeAttributeOptions(
  dataType: z.infer<typeof attributeDataTypeSchema>,
  optionsJson: string[] | null | undefined
): string[] | null {
  if (dataType !== "select" && dataType !== "multi_select") {
    return null;
  }
  const cleaned = (optionsJson ?? [])
    .map((opt) => opt.trim())
    .filter((opt) => opt.length > 0);
  return Array.from(new Set(cleaned));
}

export const createAttributeSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        ATTRIBUTE_CODE_REGEX,
        "Code must start with a letter and use lowercase letters, numbers, or underscores"
      )
      .max(60),
    label: z.string().trim().min(1, "Label is required").max(80),
    dataType: attributeDataTypeSchema,
    optionsJson: z.array(z.string()).nullable().optional(),
    isFilterable: z.boolean().default(true),
    isVariantAxis: z.boolean().default(false),
  })
  .transform((val) => ({
    ...val,
    optionsJson: normalizeAttributeOptions(val.dataType, val.optionsJson),
  }))
  .refine(
    (val) =>
      (val.dataType !== "select" && val.dataType !== "multi_select") ||
      (val.optionsJson !== null && val.optionsJson.length > 0),
    {
      path: ["optionsJson"],
      message: "Select and multi-select attributes require at least one option",
    }
  );

export const updateAttributeSchema = z
  .object({
    label: z.string().trim().min(1).max(80).optional(),
    dataType: attributeDataTypeSchema.optional(),
    optionsJson: z.array(z.string()).nullable().optional(),
    isFilterable: z.boolean().optional(),
    isVariantAxis: z.boolean().optional(),
  })
  .refine(
    (val) => {
      if (!val.dataType) {
        return true;
      }
      if (val.dataType !== "select" && val.dataType !== "multi_select") {
        return true;
      }
      if (val.optionsJson === undefined) {
        return true;
      }
      const cleaned = (val.optionsJson ?? []).filter((o) => o.trim().length > 0);
      return cleaned.length > 0;
    },
    {
      path: ["optionsJson"],
      message: "Select and multi-select attributes require at least one option",
    }
  );

export const assignCategoryAttributeSchema = z.object({
  attributeId: z.string().uuid("Invalid attribute ID"),
  isRequired: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const createBrandSchema = z
  .object({
    name: z.string().trim().min(1, "Brand name is required").max(80),
    slug: z.string().trim().optional(),
    logoUrl: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .transform((val) => ({
    ...val,
    slug: val.slug && val.slug.length > 0 ? val.slug.toLowerCase() : slugify(val.name),
    logoUrl: val.logoUrl && val.logoUrl.length > 0 ? val.logoUrl : null,
  }))
  .refine((val) => SLUG_REGEX.test(val.slug), {
    path: ["slug"],
    message: "Brand slug must contain lowercase letters, numbers, and hyphens",
  });

export const productMediaItemSchema = z.object({
  key: z.string().trim().min(1).max(300),
  url: z.string().trim().min(1).max(1000),
  alt: z.string().trim().max(200).default(""),
});

export const productRichSectionSchema = z.object({
  key: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1, "Section title is required").max(120),
  body: z.string().trim().min(1, "Section body is required").max(5000),
});

export const productVariantInputSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().trim().min(1, "SKU is required").max(64),
  pricePaisa: z.coerce
    .number()
    .int("Price must be an integer in paisa")
    .positive("Price must be greater than zero"),
  compareAtPaisa: z.coerce
    .number()
    .int()
    .positive()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  optionValuesJson: z.record(z.string(), z.string().trim()).default({}),
  stockQty: z.coerce.number().int().min(0, "Stock cannot be negative").default(0),
  lowStockThreshold: z.coerce
    .number()
    .int()
    .min(0, "Threshold cannot be negative")
    .default(5),
  batchNumber: z
    .string()
    .trim()
    .max(80)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  expiryDate: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || DATE_YYYY_MM_DD_REGEX.test(v),
      "Expiry date must be YYYY-MM-DD"
    ),
  isActive: z.boolean().default(true),
});

export const productAttributeValueInputSchema = z.object({
  attributeId: z.string().uuid(),
  values: z.array(z.string().trim()),
});

export const upsertProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters")
      .max(160),
    slug: z.string().trim().optional(),
    brandId: z
      .string()
      .uuid("Invalid brand ID")
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    primaryCategoryId: z.string().uuid("Primary category is required"),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
    shortSummary: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    mediaJson: z.array(productMediaItemSchema).default([]),
    richSectionsJson: z.array(productRichSectionSchema).default([]),
    attributeValues: z.array(productAttributeValueInputSchema).default([]),
    variants: z
      .array(productVariantInputSchema)
      .min(1, "At least one product variant is required"),
  })
  .transform((val) => ({
    ...val,
    slug: val.slug && val.slug.length > 0 ? val.slug.toLowerCase() : slugify(val.name),
  }))
  .refine((val) => SLUG_REGEX.test(val.slug), {
    path: ["slug"],
    message: "Product slug must contain lowercase letters, numbers, and hyphens",
  });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateAttributeInput = z.infer<typeof createAttributeSchema>;
export type UpdateAttributeInput = z.infer<typeof updateAttributeSchema>;
export type AssignCategoryAttributeInput = z.infer<
  typeof assignCategoryAttributeSchema
>;
export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type UpsertProductInput = z.infer<typeof upsertProductSchema>;
