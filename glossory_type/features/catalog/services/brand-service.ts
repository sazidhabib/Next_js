import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { brands } from "@/db/schema";
import { NotFoundError } from "@/lib/api-error";
import type { CreateBrandInput } from "../types/schemas";

export interface BrandRecord {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  isActive: boolean;
}

export async function listBrands(): Promise<BrandRecord[]> {
  const db = getDb();
  return db
    .select({
      id: brands.id,
      slug: brands.slug,
      name: brands.name,
      logoUrl: brands.logoUrl,
      isActive: brands.isActive,
    })
    .from(brands)
    .orderBy(asc(brands.name));
}

export async function createBrand(input: CreateBrandInput): Promise<BrandRecord> {
  const db = getDb();
  const [created] = await db
    .insert(brands)
    .values({
      name: input.name,
      slug: input.slug,
      logoUrl: input.logoUrl,
      isActive: input.isActive,
    })
    .returning({
      id: brands.id,
      slug: brands.slug,
      name: brands.name,
      logoUrl: brands.logoUrl,
      isActive: brands.isActive,
    });

  return created;
}

export async function deleteBrand(id: string): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: brands.id })
    .from(brands)
    .where(eq(brands.id, id))
    .limit(1);

  if (!existing[0]) {
    throw new NotFoundError("Brand not found");
  }

  await db.delete(brands).where(eq(brands.id, id));
}
