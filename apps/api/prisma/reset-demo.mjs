import "dotenv/config";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { PrismaClient } from "@prisma/client";

/**
 * One-click demo reset: clears the transactional churn (appointment and stay
 * requests, slot holds, audit rows) so a live demo always starts from a clean
 * state, then re-runs the synthetic seed (idempotent). Development only.
 */

const prisma = new PrismaClient();

async function main() {
  if (!/@(localhost|127\.0\.0\.1|\[::1\])(:|\/)/.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("Refusing to clear a database that is not on this computer.");
  }
  await prisma.appointmentEvent.deleteMany({});
  await prisma.appointment.deleteMany({});
  await prisma.accommodationBooking.deleteMany({});
  await prisma.accessAuditLog.deleteMany({});
  await prisma.appointmentSlot.updateMany({
    where: { status: "BOOKED" },
    data: { status: "AVAILABLE" },
  });
  console.log("Cleared demo appointments, stay requests, slot holds and audit rows.");
}

main()
  .catch((error) => {
    console.error("Demo reset failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    if (process.exitCode !== 1) {
      const seed = join(dirname(fileURLToPath(import.meta.url)), "seed.mjs");
      execSync(`node "${seed}"`, { stdio: "inherit" });
    }
  });
