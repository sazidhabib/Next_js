import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);

    return NextResponse.json(
      {
        status: "ok",
        db: "connected",
        timestamp,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        db: "unreachable",
        timestamp,
      },
      { status: 503 }
    );
  }
}
