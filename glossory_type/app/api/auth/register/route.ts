import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ConflictError,
  registerCustomer,
} from "@/features/auth/services/auth-service";
import { extractSessionMetadata } from "@/features/auth/services/session";
import { registerSchema } from "@/features/auth/types/schemas";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: z.flattenError(parsed.error),
      },
      { status: 422 }
    );
  }

  try {
    const meta = extractSessionMetadata(await headers());
    const user = await registerCustomer(parsed.data, meta);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Unable to complete registration" },
      { status: 500 }
    );
  }
}
