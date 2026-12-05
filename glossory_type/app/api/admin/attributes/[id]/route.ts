import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import {
  deleteAttributeDefinition,
  updateAttributeDefinition,
} from "@/features/catalog/services/attribute-service";
import { updateAttributeSchema } from "@/features/catalog/types/schemas";
import {
  handleApiError,
  parseJsonBody,
  parseUuidParam,
} from "@/lib/api-error";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = updateAttributeSchema.parse(rawBody);
    const attribute = await updateAttributeDefinition(
      parseUuidParam(id, "attribute ID"),
      input
    );
    return NextResponse.json({ attribute }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    await deleteAttributeDefinition(parseUuidParam(id, "attribute ID"));
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
