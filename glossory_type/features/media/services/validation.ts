import { randomUUID } from "node:crypto";
import {
  ALLOWED_MEDIA_MIME_TYPES,
  type AllowedMediaMime,
  MAX_MEDIA_BYTES,
  type MediaFolder,
} from "../types/media";

export class MediaValidationError extends Error {
  readonly statusCode = 422;

  constructor(message: string) {
    super(message);
    this.name = "MediaValidationError";
  }
}

const MIME_TO_EXTENSION: Record<AllowedMediaMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Inspects file magic bytes to identify genuine JPEG, PNG, or WebP images.
 */
export function detectImageMimeFromMagicBytes(
  buffer: Buffer
): AllowedMediaMime | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" <4 bytes> "WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Validates size, declared MIME type, and actual binary magic bytes for an uploaded image.
 */
export function validateImageUpload(input: {
  buffer: Buffer;
  declaredMimeType: string;
  sizeBytes: number;
}): AllowedMediaMime {
  if (input.sizeBytes <= 0 || input.buffer.length <= 0) {
    throw new MediaValidationError("Uploaded file is empty");
  }

  if (
    input.sizeBytes > MAX_MEDIA_BYTES ||
    input.buffer.length > MAX_MEDIA_BYTES
  ) {
    throw new MediaValidationError("Image exceeds the 5 MB maximum size limit");
  }

  const normalizedMime = input.declaredMimeType.trim().toLowerCase();
  if (
    !ALLOWED_MEDIA_MIME_TYPES.includes(normalizedMime as AllowedMediaMime)
  ) {
    throw new MediaValidationError(
      "Unsupported image format. Allowed formats: WebP, JPEG, PNG"
    );
  }

  const detectedMime = detectImageMimeFromMagicBytes(input.buffer);
  if (!detectedMime || detectedMime !== normalizedMime) {
    throw new MediaValidationError(
      "File contents do not match the declared image format"
    );
  }

  return detectedMime;
}

/**
 * Generates a collision-free, traversal-safe storage key under `<folder>/<YYYY>/<MM>/<uuid>.<ext>`.
 */
export function generateSafeMediaKey(
  folder: MediaFolder,
  mimeType: AllowedMediaMime,
  now: Date = new Date()
): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const extension = MIME_TO_EXTENSION[mimeType];
  return `${folder}/${year}/${month}/${randomUUID()}.${extension}`;
}
