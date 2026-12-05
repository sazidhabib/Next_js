import { NextResponse } from "next/server";
import { getCurrentSession } from "@/features/auth/services/session";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ user: session.user }, { status: 200 });
}
