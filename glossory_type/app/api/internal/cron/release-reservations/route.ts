import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { releaseExpiredReservations } from "@/features/orders/services/reservation-worker";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

function isAuthorizedCronRequest(
  authHeader: string | null,
  expectedSecret: string
): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }

  const providedToken = authHeader.slice("Bearer ".length).trim();
  if (!providedToken) {
    return false;
  }

  const expectedDigest = createHash("sha256").update(expectedSecret).digest();
  const providedDigest = createHash("sha256").update(providedToken).digest();
  return timingSafeEqual(expectedDigest, providedDigest);
}

export async function POST(request: Request) {
  try {
    const expectedSecret = process.env.CRON_SECRET?.trim();
    if (!expectedSecret) {
      return NextResponse.json(
        { error: "CRON_SECRET is not configured" },
        { status: 503 }
      );
    }

    if (
      !isAuthorizedCronRequest(
        request.headers.get("authorization"),
        expectedSecret
      )
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await releaseExpiredReservations();
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
