import { NextResponse } from "next/server";
import { destroyCurrentSession } from "@/features/auth/services/session";

export async function POST() {
  await destroyCurrentSession();
  return NextResponse.json({ ok: true }, { status: 200 });
}
