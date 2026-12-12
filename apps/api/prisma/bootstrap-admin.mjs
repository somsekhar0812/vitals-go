import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

function hashPassword(value) {
  const salt = randomBytes(16);
  const hash = scryptSync(value, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

async function main() {
  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error(
      "Set a valid BOOTSTRAP_ADMIN_EMAIL and a 12-128 character BOOTSTRAP_ADMIN_PASSWORD in the process environment.",
    );
  }
  const admin = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(735218904)::text`;
    const existing = await tx.user.findFirst({
      where: { platformRole: "ADMIN" },
      select: { id: true },
    });
    if (existing) {
      throw new Error(
        "A platform administrator already exists; bootstrap is one-time only.",
      );
    }
    const created = await tx.user.create({
      data: {
        email,
        passwordHash: hashPassword(password),
        platformRole: "ADMIN",
      },
      select: { id: true, email: true },
    });
    await tx.accessAuditLog.create({
      data: {
        actorId: created.id,
        resourceType: "platform_admin",
        resourceId: created.id,
        action: "BOOTSTRAP_PLATFORM_ADMIN",
        metadata: { email: created.email },
      },
    });
    return created;
  });
  console.log(`Platform administrator created: ${admin.email} (${admin.id})`);
}

main()
  .catch((error) => {
    console.error("Platform administrator bootstrap failed.", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
