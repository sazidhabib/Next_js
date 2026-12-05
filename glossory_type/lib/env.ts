import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL is required for database operations"),
  APP_URL: z.string().trim().url().default("http://localhost:3000"),
  SITE_DOMAIN: z.string().trim().min(1).default("localhost"),
  SESSION_COOKIE_NAME: z.string().trim().min(1).default("glossory_session"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Lazily parses and validates runtime server environment variables.
 * Calling this inside request/service handlers ensures `next build` does not
 * fail during static page generation when runtime secrets are absent.
 */
export function getEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    APP_URL: process.env.APP_URL || undefined,
    SITE_DOMAIN: process.env.SITE_DOMAIN || undefined,
    SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME || undefined,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${details}`);
  }

  return parsed.data;
}

/**
 * Returns the configured session cookie name without requiring DATABASE_URL.
 */
export function getSessionCookieName(): string {
  const value = process.env.SESSION_COOKIE_NAME?.trim();
  return value && value.length > 0 ? value : "glossory_session";
}
