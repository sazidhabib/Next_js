import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/services/session";
import { getMediaAdapter } from "@/features/media/services/media-adapter";
import {
  generateSafeMediaKey,
  MediaValidationError,
  validateImageUpload,
} from "@/features/media/services/validation";
import type { MediaFolder } from "@/features/media/types/media";
import { handleApiError, ValidationError } from "@/lib/api-error";

const ALLOWED_FOLDERS: ReadonlySet<string> = new Set([
  "products",
  "categories",
  "brands",
]);

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const rawFolder = formData.get("folder");

    if (!(fileEntry instanceof File)) {
      throw new ValidationError("Missing image file in form field 'file'");
    }

    const folderCandidate =
      typeof rawFolder === "string" && rawFolder.trim().length > 0
        ? rawFolder.trim().toLowerCase()
        : "products";

    if (!ALLOWED_FOLDERS.has(folderCandidate)) {
      throw new ValidationError(
        "Invalid folder. Allowed: products, categories, brands"
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validatedMime = validateImageUpload({
      buffer,
      declaredMimeType: fileEntry.type,
      sizeBytes: fileEntry.size,
    });

    const key = generateSafeMediaKey(
      folderCandidate as MediaFolder,
      validatedMime
    );
    const media = await getMediaAdapter().upload({
      buffer,
      key,
      contentType: validatedMime,
    });

    return NextResponse.json({ media }, { status: 201 });
  } catch (error) {
    if (error instanceof MediaValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    return handleApiError(error);
  }
}
