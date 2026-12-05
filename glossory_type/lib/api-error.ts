import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  ConflictError as AuthConflictError,
  InvalidCredentialsError,
} from "@/features/auth/services/auth-service";
import { AuthError } from "@/features/auth/services/session";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, "NOT_FOUND", message);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details?: unknown) {
    super(422, "VALIDATION_ERROR", message, details);
    this.name = "ValidationError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict") {
    super(409, "CONFLICT", message);
    this.name = "ConflictError";
  }
}

export class TooManyRequestsError extends AppError {
  readonly retryAfterSec: number;

  constructor(
    message = "Too many requests. Please try again later.",
    retryAfterSec = 60
  ) {
    super(429, "RATE_LIMITED", message);
    this.name = "TooManyRequestsError";
    this.retryAfterSec = Math.max(1, Math.ceil(retryAfterSec));
  }
}

function getPgErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }
  const record = error as { code?: unknown; cause?: unknown };
  if (typeof record.code === "string") {
    return record.code;
  }
  if (typeof record.cause === "object" && record.cause !== null) {
    const causeCode = (record.cause as { code?: unknown }).code;
    if (typeof causeCode === "string") {
      return causeCode;
    }
  }
  return null;
}

/**
 * Converts known application, auth, Zod, and PostgreSQL errors into consistent JSON responses.
 */
export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }

  if (
    error instanceof AuthConflictError ||
    error instanceof InvalidCredentialsError
  ) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }

  if (error instanceof TooManyRequestsError) {
    return NextResponse.json(
      { error: error.message },
      {
        status: 429,
        headers: { "Retry-After": String(error.retryAfterSec) },
      }
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      error.details !== undefined
        ? { error: error.message, details: error.details }
        : { error: error.message },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: z.flattenError(error),
      },
      { status: 422 }
    );
  }

  const pgCode = getPgErrorCode(error);
  if (pgCode === "23505") {
    return NextResponse.json(
      { error: "A record with this unique identifier already exists" },
      { status: 409 }
    );
  }
  if (pgCode === "23503") {
    return NextResponse.json(
      {
        error:
          "This record cannot be modified or deleted because other records depend on it",
      },
      { status: 409 }
    );
  }

  console.error("Unhandled API error:", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred" },
    { status: 500 }
  );
}

/**
 * Safely parses a JSON request body, throwing a 400 AppError if malformed.
 */
export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(400, "INVALID_JSON", "Invalid JSON payload");
  }
}

const uuidSchema = z.string().uuid();

/**
 * Validates that a dynamic route parameter is a valid UUID, throwing 422 otherwise.
 */
export function parseUuidParam(value: string, label = "ID"): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError(`Invalid ${label}`);
  }
  return parsed.data;
}
