import "dotenv/config";
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "./index";
import {
  attributeDefinitions,
  brands,
  categories,
  categoryAttributes,
  productAttributeValues,
  products,
  productVariants,
  shippingZones,
  users,
} from "./schema";
import { hashPassword } from "@/features/auth/services/password";

async function seedAdminUser(): Promise<void> {
  const db = getDb();
  const email = (
    process.env.SEED_ADMIN_EMAIL?.trim() || "admin@glossory.local"
  ).toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing[0]) {
    return;
  }

  await db
    .insert(users)
    .values({
      name: "Store Admin",
      email,
      passwordHash: hashPassword(password),
      role: "ADMIN",
      isActive: true,
    })
    .onConflictDoNothing();
}

async function seedShippingZones(): Promise<void> {
  const db = getDb();
  const zones = [
    {
      code: "INSIDE_DHAKA",
      name: "Inside Dhaka",
      feePaisa: 7000,
      freeOverPaisa: 150000,
      estimatedDays: "1–2 business days",
      sortOrder: 1,
      isActive: true,
    },
    {
      code: "OUTSIDE_DHAKA",
      name: "Outside Dhaka",
      feePaisa: 13000,
      freeOverPaisa: 200000,
      estimatedDays: "2–4 business days",
      sortOrder: 2,
      isActive: true,
    },
  ];

  for (const zone of zones) {
    await db
      .insert(shippingZones)
      .values(zone)
      .onConflictDoUpdate({
        target: shippingZones.code,
        set: {
          name: zone.name,
          feePaisa: zone.feePaisa,
          freeOverPaisa: zone.freeOverPaisa,
          estimatedDays: zone.estimatedDays,
          sortOrder: zone.sortOrder,
          isActive: zone.isActive,
        },
      });
  }
}

async function upsertCategory(input: {
  slug: string;
  name: string;
  description: string;
  parentId?: string | null;
  sortOrder: number;
}): Promise<string> {
  const db = getDb();
  const [row] = await db
    .insert(categories)
    .values({
      slug: input.slug,
      name: input.name,
      description: input.description,
      parentId: input.parentId ?? null,
      sortOrder: input.sortOrder,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: categories.slug,
      set: {
        name: input.name,
        description: input.description,
        parentId: input.parentId ?? null,
        sortOrder: input.sortOrder,
      },
    })
    .returning({ id: categories.id });

  return row.id;
}

async function upsertBrand(input: {
  slug: string;
  name: string;
}): Promise<string> {
  const db = getDb();
  const [row] = await db
    .insert(brands)
    .values({
      slug: input.slug,
      name: input.name,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: brands.slug,
      set: { name: input.name },
    })
    .returning({ id: brands.id });

  return row.id;
}

async function upsertAttribute(input: {
  code: string;
  label: string;
  dataType: "select" | "multi_select" | "boolean" | "number" | "text";
  optionsJson: string[] | null;
  isFilterable: boolean;
  isVariantAxis: boolean;
}): Promise<string> {
  const db = getDb();
  const [row] = await db
    .insert(attributeDefinitions)
    .values(input)
    .onConflictDoUpdate({
      target: attributeDefinitions.code,
      set: {
        label: input.label,
        dataType: input.dataType,
        optionsJson: input.optionsJson,
        isFilterable: input.isFilterable,
        isVariantAxis: input.isVariantAxis,
      },
    })
    .returning({ id: attributeDefinitions.id });

  return row.id;
}

async function seedCatalog(): Promise<void> {
  const db = getDb();

  // Brands
  const glowVedaId = await upsertBrand({ slug: "glowveda", name: "GlowVeda" });
  const pureVitalId = await upsertBrand({
    slug: "purevital",
    name: "PureVital",
  });

  // Categories
  const beautyId = await upsertCategory({
    slug: "beauty",
    name: "Women's Beauty",
    description: "Curated skincare and everyday beauty essentials.",
    sortOrder: 1,
  });
  const skincareId = await upsertCategory({
    slug: "skincare",
    name: "Skincare",
    description: "Serums, moisturizers, and gentle cleansers.",
    parentId: beautyId,
    sortOrder: 1,
  });
  const makeupId = await upsertCategory({
    slug: "makeup",
    name: "Makeup",
    description: "Everyday lip tints, foundations, and skin-first makeup.",
    parentId: beautyId,
    sortOrder: 2,
  });

  const wellnessId = await upsertCategory({
    slug: "wellness",
    name: "Wellness",
    description: "Daily nutrition and targeted women's supplements.",
    sortOrder: 2,
  });
  const multivitaminsId = await upsertCategory({
    slug: "multivitamins",
    name: "Multivitamins",
    description: "Daily multivitamins for energy, immunity, hair & skin.",
    parentId: wellnessId,
    sortOrder: 1,
  });

  // Attributes
  const skinTypeAttrId = await upsertAttribute({
    code: "skin_type",
    label: "Skin Type",
    dataType: "multi_select",
    optionsJson: ["Dry", "Oily", "Combination", "Sensitive", "All Skin Types"],
    isFilterable: true,
    isVariantAxis: false,
  });
  const parabenFreeAttrId = await upsertAttribute({
    code: "paraben_free",
    label: "Paraben Free",
    dataType: "boolean",
    optionsJson: null,
    isFilterable: true,
    isVariantAxis: false,
  });
  const shadeAttrId = await upsertAttribute({
    code: "shade",
    label: "Shade",
    dataType: "select",
    optionsJson: ["Rose Nude", "Berry Flush", "Coral Glow"],
    isFilterable: true,
    isVariantAxis: true,
  });
  const volumeMlAttrId = await upsertAttribute({
    code: "volume_ml",
    label: "Volume (ml)",
    dataType: "select",
    optionsJson: ["30 ml", "50 ml", "100 ml"],
    isFilterable: true,
    isVariantAxis: true,
  });
  const formAttrId = await upsertAttribute({
    code: "form",
    label: "Form",
    dataType: "select",
    optionsJson: ["Tablets", "Capsules", "Gummies"],
    isFilterable: true,
    isVariantAxis: false,
  });
  const targetBenefitAttrId = await upsertAttribute({
    code: "target_benefit",
    label: "Target Benefit",
    dataType: "multi_select",
    optionsJson: ["Hair & Nails", "Skin Radiance", "Daily Energy", "Immunity"],
    isFilterable: true,
    isVariantAxis: false,
  });
  const packCountAttrId = await upsertAttribute({
    code: "pack_count",
    label: "Pack Count",
    dataType: "select",
    optionsJson: ["30 Capsules", "60 Capsules", "90 Capsules"],
    isFilterable: true,
    isVariantAxis: true,
  });

  const categoryAttrLinks = [
    { categoryId: beautyId, attributeId: skinTypeAttrId, isRequired: false, sortOrder: 1 },
    { categoryId: beautyId, attributeId: parabenFreeAttrId, isRequired: false, sortOrder: 2 },
    { categoryId: beautyId, attributeId: shadeAttrId, isRequired: false, sortOrder: 3 },
    { categoryId: beautyId, attributeId: volumeMlAttrId, isRequired: false, sortOrder: 4 },
    { categoryId: multivitaminsId, attributeId: formAttrId, isRequired: true, sortOrder: 1 },
    { categoryId: multivitaminsId, attributeId: targetBenefitAttrId, isRequired: false, sortOrder: 2 },
    { categoryId: multivitaminsId, attributeId: packCountAttrId, isRequired: true, sortOrder: 3 },
  ];

  for (const link of categoryAttrLinks) {
    await db
      .insert(categoryAttributes)
      .values(link)
      .onConflictDoNothing();
  }

  interface DemoProductSeed {
    slug: string;
    name: string;
    brandId: string;
    primaryCategoryId: string;
    shortSummary: string;
    mediaJson: Array<{ key: string; url: string; alt: string }>;
    richSectionsJson: Array<{ key: string; title: string; body: string }>;
    variants: Array<{
      sku: string;
      pricePaisa: number;
      compareAtPaisa: number | null;
      optionValuesJson: Record<string, string>;
      stockQty: number;
      lowStockThreshold: number;
      batchNumber: string;
      expiryDate: string;
    }>;
    attributes: Array<{ attributeId: string; value: string }>;
  }

  const demoProducts: DemoProductSeed[] = [
    {
      slug: "glowveda-vitamin-c-radiance-serum",
      name: "GlowVeda Vitamin C 15% Radiance Serum",
      brandId: glowVedaId,
      primaryCategoryId: skincareId,
      shortSummary:
        "Brightening daily serum with 15% Vitamin C, Niacinamide, and Hyaluronic Acid.",
      mediaJson: [
        {
          key: "demo/vitamin-c-serum.jpg",
          url: "/demo/vitamin-c-serum.jpg",
          alt: "GlowVeda Vitamin C 15% Radiance Serum bottle",
        },
      ],
      richSectionsJson: [
        {
          key: "ingredients",
          title: "Key Ingredients",
          body: "Aqua, 3-O-Ethyl Ascorbic Acid (15%), Niacinamide (2%), Sodium Hyaluronate, Ferulic Acid, Panthenol.",
        },
        {
          key: "how_to_use",
          title: "How to Use",
          body: "Apply 2–3 drops onto clean, dry skin every morning before moisturizer and broad-spectrum sunscreen.",
        },
        {
          key: "disclaimer",
          title: "Safety & Patch Test",
          body: "For external use only. Perform a 24-hour patch test before first use.",
        },
      ],
      variants: [
        {
          sku: "GV-VITC-30ML",
          pricePaisa: 115000,
          compareAtPaisa: 135000,
          optionValuesJson: { volume_ml: "30 ml" },
          stockQty: 40,
          lowStockThreshold: 5,
          batchNumber: "GV2608A",
          expiryDate: "2028-08-31",
        },
        {
          sku: "GV-VITC-50ML",
          pricePaisa: 165000,
          compareAtPaisa: 190000,
          optionValuesJson: { volume_ml: "50 ml" },
          stockQty: 25,
          lowStockThreshold: 5,
          batchNumber: "GV2608B",
          expiryDate: "2028-08-31",
        },
      ],
      attributes: [
        { attributeId: skinTypeAttrId, value: "All Skin Types" },
        { attributeId: skinTypeAttrId, value: "Combination" },
        { attributeId: parabenFreeAttrId, value: "true" },
      ],
    },
    {
      slug: "purevital-womens-daily-multivitamin",
      name: "PureVital Women's Complete Daily Multivitamin",
      brandId: pureVitalId,
      primaryCategoryId: multivitaminsId,
      shortSummary:
        "24 essential vitamins and minerals with Biotin, Iron, Folate, and Vitamin D3.",
      mediaJson: [
        {
          key: "demo/womens-multivitamin.jpg",
          url: "/demo/womens-multivitamin.jpg",
          alt: "PureVital Women's Complete Daily Multivitamin bottle",
        },
      ],
      richSectionsJson: [
        {
          key: "supplement_facts",
          title: "Supplement Facts",
          body: "Per serving: Vitamin D3 1000 IU, Iron 18 mg, Biotin 300 mcg, Folate 400 mcg, Vitamin C 90 mg, Zinc 11 mg.",
        },
        {
          key: "dosage",
          title: "Dosage & Usage",
          body: "Take 1 capsule daily with a meal and a full glass of water, or as directed by your healthcare professional.",
        },
        {
          key: "disclaimer",
          title: "Wellness Disclaimer",
          body: "Dietary supplement. Not intended to diagnose, treat, cure, or prevent any disease.",
        },
      ],
      variants: [
        {
          sku: "PV-WOMV-30",
          pricePaisa: 95000,
          compareAtPaisa: 110000,
          optionValuesJson: { pack_count: "30 Capsules" },
          stockQty: 50,
          lowStockThreshold: 8,
          batchNumber: "PV2610A",
          expiryDate: "2028-10-31",
        },
        {
          sku: "PV-WOMV-60",
          pricePaisa: 175000,
          compareAtPaisa: 205000,
          optionValuesJson: { pack_count: "60 Capsules" },
          stockQty: 30,
          lowStockThreshold: 8,
          batchNumber: "PV2610B",
          expiryDate: "2028-10-31",
        },
      ],
      attributes: [
        { attributeId: formAttrId, value: "Capsules" },
        { attributeId: targetBenefitAttrId, value: "Hair & Nails" },
        { attributeId: targetBenefitAttrId, value: "Daily Energy" },
        { attributeId: targetBenefitAttrId, value: "Immunity" },
      ],
    },
    {
      slug: "glowveda-velvet-lip-cheek-tint",
      name: "GlowVeda Velvet Lip & Cheek Tint",
      brandId: glowVedaId,
      primaryCategoryId: makeupId,
      shortSummary:
        "Weightless, buildable matte-velvet pigment infused with Shea Butter and Vitamin E.",
      mediaJson: [
        {
          key: "demo/velvet-lip-tint.jpg",
          url: "/demo/velvet-lip-tint.jpg",
          alt: "GlowVeda Velvet Lip & Cheek Tint",
        },
      ],
      richSectionsJson: [
        {
          key: "ingredients",
          title: "Key Ingredients",
          body: "Dimethicone, Butyrospermum Parkii (Shea) Butter, Tocopherol (Vitamin E), Jojoba Esters, Iron Oxides.",
        },
        {
          key: "how_to_use",
          title: "How to Use",
          body: "Dab onto lips or cheeks with the plush applicator and blend gently with fingertips.",
        },
      ],
      variants: [
        {
          sku: "GV-LIPT-ROSE",
          pricePaisa: 68000,
          compareAtPaisa: 79000,
          optionValuesJson: { shade: "Rose Nude" },
          stockQty: 35,
          lowStockThreshold: 5,
          batchNumber: "GV2611R",
          expiryDate: "2028-11-30",
        },
        {
          sku: "GV-LIPT-BERRY",
          pricePaisa: 68000,
          compareAtPaisa: 79000,
          optionValuesJson: { shade: "Berry Flush" },
          stockQty: 28,
          lowStockThreshold: 5,
          batchNumber: "GV2611B",
          expiryDate: "2028-11-30",
        },
        {
          sku: "GV-LIPT-CORAL",
          pricePaisa: 68000,
          compareAtPaisa: 79000,
          optionValuesJson: { shade: "Coral Glow" },
          stockQty: 22,
          lowStockThreshold: 5,
          batchNumber: "GV2611C",
          expiryDate: "2028-11-30",
        },
      ],
      attributes: [
        { attributeId: skinTypeAttrId, value: "All Skin Types" },
        { attributeId: parabenFreeAttrId, value: "true" },
      ],
    },
    {
      slug: "glowveda-ceramide-barrier-moisturizer",
      name: "GlowVeda Ceramide Barrier Repair Moisturizer",
      brandId: glowVedaId,
      primaryCategoryId: skincareId,
      shortSummary:
        "Rich yet non-greasy 5-ceramide cream formulated to calm redness and lock in 24-hour hydration.",
      mediaJson: [
        {
          key: "demo/ceramide-moisturizer.jpg",
          url: "/demo/ceramide-moisturizer.jpg",
          alt: "GlowVeda Ceramide Barrier Repair Moisturizer jar",
        },
      ],
      richSectionsJson: [
        {
          key: "ingredients",
          title: "Key Ingredients",
          body: "Ceramide NP, Ceramide AP, Ceramide EOP, Centella Asiatica Extract, Squalane, Glycerin, Panthenol.",
        },
        {
          key: "how_to_use",
          title: "How to Use",
          body: "Massage a pearl-sized amount onto damp face and neck morning and night after serum.",
        },
      ],
      variants: [
        {
          sku: "GV-CERA-50ML",
          pricePaisa: 129000,
          compareAtPaisa: 145000,
          optionValuesJson: { volume_ml: "50 ml" },
          stockQty: 32,
          lowStockThreshold: 5,
          batchNumber: "GV2609M",
          expiryDate: "2028-09-30",
        },
      ],
      attributes: [
        { attributeId: skinTypeAttrId, value: "Dry" },
        { attributeId: skinTypeAttrId, value: "Sensitive" },
        { attributeId: parabenFreeAttrId, value: "true" },
      ],
    },
    {
      slug: "glowveda-daily-sunscreen-spf50",
      name: "GlowVeda Invisible Daily Sunscreen SPF 50+ PA++++",
      brandId: glowVedaId,
      primaryCategoryId: skincareId,
      shortSummary:
        "Zero-white-cast broad-spectrum gel-lotion tailored for humid Bangladesh weather.",
      mediaJson: [
        {
          key: "demo/daily-sunscreen.jpg",
          url: "/demo/daily-sunscreen.jpg",
          alt: "GlowVeda Invisible Daily Sunscreen SPF 50+ tube",
        },
      ],
      richSectionsJson: [
        {
          key: "ingredients",
          title: "Key Ingredients",
          body: "Tinosorb S, Uvinul A Plus, Niacinamide, Aloe Barbadensis Leaf Juice, Tocopherol.",
        },
        {
          key: "how_to_use",
          title: "How to Use",
          body: "Apply generously across face and neck 15 minutes before sun exposure. Reapply every 2–3 hours outdoors.",
        },
      ],
      variants: [
        {
          sku: "GV-SUN-50ML",
          pricePaisa: 98000,
          compareAtPaisa: null,
          optionValuesJson: { volume_ml: "50 ml" },
          stockQty: 45,
          lowStockThreshold: 6,
          batchNumber: "GV2612S",
          expiryDate: "2028-12-31",
        },
      ],
      attributes: [
        { attributeId: skinTypeAttrId, value: "Oily" },
        { attributeId: skinTypeAttrId, value: "Combination" },
        { attributeId: skinTypeAttrId, value: "All Skin Types" },
        { attributeId: parabenFreeAttrId, value: "true" },
      ],
    },
    {
      slug: "purevital-biotin-collagen-hair-gummies",
      name: "PureVital Biotin & Collagen Hair & Skin Gummies",
      brandId: pureVitalId,
      primaryCategoryId: multivitaminsId,
      shortSummary:
        "Mixed-berry pectin gummies with 5,000 mcg Biotin, Marine Collagen Peptides, and Vitamin E.",
      mediaJson: [
        {
          key: "demo/biotin-gummies.jpg",
          url: "/demo/biotin-gummies.jpg",
          alt: "PureVital Biotin & Collagen Hair & Skin Gummies jar",
        },
      ],
      richSectionsJson: [
        {
          key: "supplement_facts",
          title: "Supplement Facts",
          body: "Per 2 gummies: Biotin 5,000 mcg, Hydrolyzed Collagen 150 mg, Vitamin C 45 mg, Vitamin E 15 mg, Zinc 5 mg.",
        },
        {
          key: "dosage",
          title: "Dosage & Usage",
          body: "Chew 2 gummies daily after a meal. Do not exceed the recommended serving.",
        },
        {
          key: "disclaimer",
          title: "Wellness Disclaimer",
          body: "Dietary supplement. Not intended to diagnose, treat, cure, or prevent any disease.",
        },
      ],
      variants: [
        {
          sku: "PV-BIOT-60",
          pricePaisa: 125000,
          compareAtPaisa: 140000,
          optionValuesJson: { pack_count: "60 Capsules" },
          stockQty: 38,
          lowStockThreshold: 6,
          batchNumber: "PV2611G",
          expiryDate: "2028-11-30",
        },
      ],
      attributes: [
        { attributeId: formAttrId, value: "Gummies" },
        { attributeId: targetBenefitAttrId, value: "Hair & Nails" },
        { attributeId: targetBenefitAttrId, value: "Skin Radiance" },
      ],
    },
  ];

  for (const item of demoProducts) {
    const [prod] = await db
      .insert(products)
      .values({
        slug: item.slug,
        name: item.name,
        brandId: item.brandId,
        primaryCategoryId: item.primaryCategoryId,
        status: "ACTIVE",
        shortSummary: item.shortSummary,
        mediaJson: item.mediaJson,
        richSectionsJson: item.richSectionsJson,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: item.name,
          brandId: item.brandId,
          primaryCategoryId: item.primaryCategoryId,
          status: "ACTIVE",
          shortSummary: item.shortSummary,
          mediaJson: item.mediaJson,
          richSectionsJson: item.richSectionsJson,
        },
      })
      .returning({ id: products.id });

    await db
      .insert(productVariants)
      .values(
        item.variants.map((v) => ({
          productId: prod.id,
          sku: v.sku,
          pricePaisa: v.pricePaisa,
          compareAtPaisa: v.compareAtPaisa,
          optionValuesJson: v.optionValuesJson,
          stockQty: v.stockQty,
          reservedQty: 0,
          lowStockThreshold: v.lowStockThreshold,
          batchNumber: v.batchNumber,
          expiryDate: v.expiryDate,
          isActive: true,
        }))
      )
      .onConflictDoNothing();

    if (item.attributes.length > 0) {
      await db
        .insert(productAttributeValues)
        .values(
          item.attributes.map((a) => ({
            productId: prod.id,
            attributeId: a.attributeId,
            value: a.value,
          }))
        )
        .onConflictDoNothing();
    }
  }
}

async function main(): Promise<void> {
  try {
    await seedAdminUser();
    await seedShippingZones();
    await seedCatalog();
    console.log("Database seed completed successfully.");
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error("Database seed failed:", error);
  process.exitCode = 1;
});
