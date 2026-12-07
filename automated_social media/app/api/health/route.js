import { NextResponse } from "next/server";
import { initDB, sequelize } from "@/lib/db";

export async function GET() {
  const status = await initDB();

  if (!status.isConnected) {
    return NextResponse.json(
      {
        ok: false,
        database: "disconnected",
        error: status.error || "Unable to connect to MySQL database.",
      },
      { status: 500 }
    );
  }

  try {
    await sequelize.query("SELECT 1 AS ok");
    return NextResponse.json({
      ok: true,
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        database: "error",
        error: err.message,
      },
      { status: 500 }
    );
  }
}
