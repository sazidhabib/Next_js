import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  createAttributeDefinition,
  listAttributeDefinitions,
} from "@/features/catalog/services/attribute-service";
import { createAttributeSchema } from "@/features/catalog/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";

export async function GET() {
  try {
    await requireAdmin();
    const attributes = await listAttributeDefinitions();
    return NextResponse.json({ attributes }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await parseJsonBody(request);
    const input = createAttributeSchema.parse(rawBody);
    const attribute = await createAttributeDefinition(input);
    return NextResponse.json({ attribute }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
