import { eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { mergeGuestCartIntoUser } from "@/features/cart/services/cart-service";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/format";
import type { LoginInput, RegisterInput, SessionUser } from "../types/schemas";
import { hashPassword, verifyPassword } from "./password";
import { createSession, type SessionMetadata } from "./session";

export class ConflictError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class InvalidCredentialsError extends Error {
  readonly statusCode = 401;

  constructor(message = "Invalid credentials") {
    super(message);
    this.name = "InvalidCredentialsError";
  }
}

function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const err = error as { code?: unknown; cause?: unknown };
  if (err.code === "23505") {
    return true;
  }
  if (typeof err.cause === "object" && err.cause !== null) {
    return (err.cause as { code?: unknown }).code === "23505";
  }
  return false;
}

function toSessionUser(row: {
  id: string;
  email: string | null;
  phone: string | null;
  name: string;
  role: "CUSTOMER" | "ADMIN";
}): SessionUser {
  return {
    id: row.id,
    email: row.email,
    phone: row.phone,
    name: row.name,
    role: row.role,
  };
}

/**
 * Registers a new CUSTOMER account, enforces unique email/phone, and opens a session.
 */
export async function registerCustomer(
  input: RegisterInput,
  meta?: SessionMetadata
): Promise<SessionUser> {
  const db = getDb();

  const existingFilters = [eq(users.email, input.email)];
  if (input.phone) {
    existingFilters.push(eq(users.phone, input.phone));
  }

  const existing = await db
    .select({ id: users.id, email: users.email, phone: users.phone })
    .from(users)
    .where(
      existingFilters.length === 1
        ? existingFilters[0]
        : or(...existingFilters)
    )
    .limit(1);

  if (existing[0]) {
    if (existing[0].email === input.email) {
      throw new ConflictError("An account with this email already exists");
    }
    throw new ConflictError("An account with this phone number already exists");
  }

  const passwordHash = hashPassword(input.password);

  let inserted: SessionUser | undefined;
  try {
    const rows = await db
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        passwordHash,
        role: "CUSTOMER",
      })
      .returning({
        id: users.id,
        email: users.email,
        phone: users.phone,
        name: users.name,
        role: users.role,
      });
    inserted = rows[0] ? toSessionUser(rows[0]) : undefined;
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new ConflictError("An account with these credentials already exists");
    }
    throw error;
  }

  if (!inserted) {
    throw new Error("Failed to create user record");
  }

  await createSession(inserted.id, meta);
  try {
    await mergeGuestCartIntoUser(inserted.id);
  } catch {
    // Non-blocking: cart merge failure should never block account registration
  }
  return inserted;
}

/**
 * Authenticates an active user by email or BD phone and opens a new session.
 */
export async function loginWithCredentials(
  input: LoginInput,
  meta?: SessionMetadata
): Promise<SessionUser> {
  const db = getDb();
  const rawIdentifier = input.identifier.trim();

  let lookupFilter;
  if (rawIdentifier.includes("@")) {
    lookupFilter = eq(users.email, rawIdentifier.toLowerCase());
  } else {
    const normalizedPhone = normalizeBdPhone(rawIdentifier);
    if (!isValidBdPhone(normalizedPhone)) {
      throw new InvalidCredentialsError();
    }
    lookupFilter = eq(users.phone, normalizedPhone);
  }

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      phone: users.phone,
      name: users.name,
      role: users.role,
      passwordHash: users.passwordHash,
      isActive: users.isActive,
    })
    .from(users)
    .where(lookupFilter)
    .limit(1);

  const user = rows[0];
  if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
    throw new InvalidCredentialsError();
  }

  await createSession(user.id, meta);
  try {
    await mergeGuestCartIntoUser(user.id);
  } catch {
    // Non-blocking: cart merge failure should never block sign-in
  }
  return toSessionUser(user);
}
