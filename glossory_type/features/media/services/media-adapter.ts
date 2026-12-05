import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import type {
  AllowedMediaMime,
  MediaAdapter,
  MediaUploadResult,
} from "../types/media";

interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
  forcePathStyle: boolean;
}

function readS3Config(): S3Config {
  const driver = (process.env.MEDIA_DRIVER || "minio").toLowerCase();
  const endpoint = process.env.S3_ENDPOINT?.trim();
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  const publicBaseUrl = process.env.S3_PUBLIC_BASE_URL?.trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicBaseUrl) {
    throw new Error(
      "Missing required S3 media configuration (S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL)"
    );
  }

  return {
    endpoint,
    region: process.env.S3_REGION?.trim() || "auto",
    bucket,
    accessKeyId,
    secretAccessKey,
    publicBaseUrl: publicBaseUrl.replace(/\/+$/, ""),
    forcePathStyle: driver === "minio",
  };
}

export class S3MediaAdapter implements MediaAdapter {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor(config: S3Config) {
    this.bucket = config.bucket;
    this.publicBaseUrl = config.publicBaseUrl;
    this.client = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  async upload(input: {
    buffer: Buffer;
    key: string;
    contentType: AllowedMediaMime;
  }): Promise<MediaUploadResult> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.buffer,
        ContentType: input.contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    return {
      key: input.key,
      url: `${this.publicBaseUrl}/${input.key}`,
      contentType: input.contentType,
      sizeBytes: input.buffer.length,
    };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      })
    );
  }
}

export class LocalMediaAdapter implements MediaAdapter {
  private readonly rootDir: string;

  constructor(rootDir = path.join(process.cwd(), "public", "uploads")) {
    this.rootDir = rootDir;
  }

  private resolveSafePath(key: string): string {
    const normalizedKey = key.replace(/^\/+/, "");
    const resolved = path.resolve(this.rootDir, normalizedKey);
    const rootResolved = path.resolve(this.rootDir);
    if (!resolved.startsWith(`${rootResolved}${path.sep}`)) {
      throw new Error("Invalid media key path");
    }
    return resolved;
  }

  async upload(input: {
    buffer: Buffer;
    key: string;
    contentType: AllowedMediaMime;
  }): Promise<MediaUploadResult> {
    const targetPath = this.resolveSafePath(input.key);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, input.buffer);

    return {
      key: input.key,
      url: `/uploads/${input.key}`,
      contentType: input.contentType,
      sizeBytes: input.buffer.length,
    };
  }

  async delete(key: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    try {
      await unlink(targetPath);
    } catch (error) {
      if ((error as { code?: string }).code !== "ENOENT") {
        throw error;
      }
    }
  }
}

/**
 * Selects the configured MediaAdapter (`minio`, `r2`, or `local` for dev fallback).
 */
export function getMediaAdapter(): MediaAdapter {
  const driver = (process.env.MEDIA_DRIVER || "minio").trim().toLowerCase();
  if (driver === "local") {
    return new LocalMediaAdapter();
  }
  return new S3MediaAdapter(readS3Config());
}
