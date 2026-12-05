import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { loginWithCredentials } from "@/features/auth/services/auth-service";
import { extractSessionMetadata } from "@/features/auth/services/session";
import { loginSchema } from "@/features/auth/types/schemas";
import { handleApiError, parseJsonBody } from "@/lib/api-error";
import { assertLoginRateLimit, extractClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const headerStore = await headers();
    assertLoginRateLimit(extractClientIp(headerStore));

    const rawBody = await parseJsonBody(request);
    const input = loginSchema.parse(rawBody);
    const meta = extractSessionMetadata(headerStore);
    const user = await loginWithCredentials(input, meta);

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
