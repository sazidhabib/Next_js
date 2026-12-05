import { describe, expect, it } from "vitest";
import {
  detectImageMimeFromMagicBytes,
  generateSafeMediaKey,
  MediaValidationError,
  validateImageUpload,
} from "@/features/media/services/validation";
import { MAX_MEDIA_BYTES } from "@/features/media/types/media";

const JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

const WEBP_BUFFER = Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 ", "ascii");

describe("detectImageMimeFromMagicBytes", () => {
  it("detects valid JPEG, PNG, and WebP signatures", () => {
    expect(detectImageMimeFromMagicBytes(JPEG_BUFFER)).toBe("image/jpeg");
    expect(detectImageMimeFromMagicBytes(PNG_BUFFER)).toBe("image/png");
    expect(detectImageMimeFromMagicBytes(WEBP_BUFFER)).toBe("image/webp");
  });

  it("returns null for non-image or truncated buffers", () => {
    expect(detectImageMimeFromMagicBytes(Buffer.from("hello world"))).toBeNull();
    expect(detectImageMimeFromMagicBytes(Buffer.from([0xff, 0xd8]))).toBeNull();
  });
});

describe("validateImageUpload", () => {
  it("accepts matching valid images within 5 MB", () => {
    expect(
      validateImageUpload({
        buffer: JPEG_BUFFER,
        declaredMimeType: "image/jpeg",
        sizeBytes: JPEG_BUFFER.length,
      })
    ).toBe("image/jpeg");

    expect(
      validateImageUpload({
        buffer: PNG_BUFFER,
        declaredMimeType: "image/png",
        sizeBytes: PNG_BUFFER.length,
      })
    ).toBe("image/png");

    expect(
      validateImageUpload({
        buffer: WEBP_BUFFER,
        declaredMimeType: "image/webp",
        sizeBytes: WEBP_BUFFER.length,
      })
    ).toBe("image/webp");
  });

  it("rejects empty files, oversized files, unsupported MIMEs, and spoofed magic bytes", () => {
    expect(() =>
      validateImageUpload({
        buffer: Buffer.alloc(0),
        declaredMimeType: "image/png",
        sizeBytes: 0,
      })
    ).toThrow(MediaValidationError);

    expect(() =>
      validateImageUpload({
        buffer: PNG_BUFFER,
        declaredMimeType: "image/png",
        sizeBytes: MAX_MEDIA_BYTES + 1,
      })
    ).toThrow(MediaValidationError);

    expect(() =>
      validateImageUpload({
        buffer: PNG_BUFFER,
        declaredMimeType: "image/svg+xml",
        sizeBytes: PNG_BUFFER.length,
      })
    ).toThrow(MediaValidationError);

    // PNG magic bytes claiming JPEG
    expect(() =>
      validateImageUpload({
        buffer: PNG_BUFFER,
        declaredMimeType: "image/jpeg",
        sizeBytes: PNG_BUFFER.length,
      })
    ).toThrow(MediaValidationError);

    // Plain text claiming PNG
    expect(() =>
      validateImageUpload({
        buffer: Buffer.from("<script>alert(1)</script>"),
        declaredMimeType: "image/png",
        sizeBytes: 25,
      })
    ).toThrow(MediaValidationError);
  });
});

describe("generateSafeMediaKey", () => {
  it("produces traversal-free <folder>/<YYYY>/<MM>/<uuid>.<ext> keys", () => {
    const fixedDate = new Date("2026-12-05T08:00:00.000Z");
    const key = generateSafeMediaKey("products", "image/webp", fixedDate);

    expect(key).toMatch(
      /^products\/2026\/12\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/
    );
    expect(key).not.toContain("..");
  });
});
