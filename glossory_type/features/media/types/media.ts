export const ALLOWED_MEDIA_MIME_TYPES = [
  "image/webp",
  "image/jpeg",
  "image/png",
] as const;

export type AllowedMediaMime = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

export type MediaFolder = "products" | "categories" | "brands";

export interface MediaUploadResult {
  key: string;
  url: string;
  contentType: AllowedMediaMime;
  sizeBytes: number;
}

export interface MediaAdapter {
  upload(input: {
    buffer: Buffer;
    key: string;
    contentType: AllowedMediaMime;
  }): Promise<MediaUploadResult>;
  delete(key: string): Promise<void>;
}
