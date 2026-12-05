import "dotenv/config";
import { closeDb } from "@/db";
import { releaseExpiredReservations } from "@/features/orders/services/reservation-worker";

async function main(): Promise<void> {
  try {
    const result = await releaseExpiredReservations();
    console.log(
      JSON.stringify({
        job: "release-expired-reservations",
        timestamp: new Date().toISOString(),
        ...result,
      })
    );
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error("Failed to release expired reservations:", error);
  process.exitCode = 1;
});
