import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { getSessionCookieName } from "@/lib/env";
import type { SessionUser } from "../types/schemas";

const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export class AuthError extends Error {
  readonly code: "UNAUTHORIZED" | "FORBIDDEN";
  readonly statusCode: 401 | 403;

  constructor(code: "UNAUTHORIZED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.statusCode = code === "UNAUTHORIZED" ? 401 : 403;
  }
}

export interface SessionMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export function extractSessionMetadata(headerStore: Headers): SessionMetadata {
  const forwardedFor = headerStore.get("x-forwarded-for");
  const firstForwardedIp = forwardedFor?.split(",")[0]?.trim() || null;
  const ipAddress = firstForwardedIp ?? headerStore.get("x-real-ip");

  return {
    ipAddress,
    userAgent: headerStore.get("user-agent"),
  };
}

function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Persists a new DB session for `userId` and sets the HTTP-only session cookie.
 */
export async function createSession(
  userId: string,
  meta?: SessionMetadata
): Promise<void> {
  const db = getDb();
  const rawToken = randomBytes(32).toString("base64url");
  const sessionId = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: sessionId,
    userId,
    expiresAt,
    ipAddress: meta?.ipAddress ?? null,
    userAgent: meta?.userAgent ?? null,
  });

  const cookieStore = await cookies();
  cookieStore.set(getSessionCookieName(), rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Reads the HTTP-only session cookie and returns the active session + user, or null.
 */
export async function getCurrentSession(): Promise<{
  sessionId: string;
  user: SessionUser;
} | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(getSessionCookieName())?.value;
  if (!rawToken) {
    return null;
  }

  const sessionId = hashSessionToken(rawToken);
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      email: users.email,
      phone: users.phone,
      name: users.name,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.id, sessionId),
        gt(sessions.expiresAt, now),
        eq(users.isActive, true)
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    sessionId: row.sessionId,
    user: {
      id: row.userId,
      email: row.email,
      phone: row.phone,
      name: row.name,
      role: row.role,
    },
  };
}

/**
 * Ensures the request has a valid authenticated session.
 */
export async function requireUser(): Promise<SessionUser> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AuthError("UNAUTHORIZED", "Authentication required");
  }
  return session.user;
}

/**
 * Ensures the request is authenticated as an active ADMIN user.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new AuthError("FORBIDDEN", "Admin access required");
  }
  return user;
}

/**
 * Deletes the current session from PostgreSQL (if any) and clears the cookie.
 */
export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const cookieName = getSessionCookieName();
  const rawToken = cookieStore.get(cookieName)?.value;

  if (rawToken) {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.id, hashSessionToken(rawToken)));
  }

  cookieStore.delete(cookieName);
}
