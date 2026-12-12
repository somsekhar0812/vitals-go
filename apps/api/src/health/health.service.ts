import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service.js";

@Injectable()
export class HealthService {
  private readonly startedAt = Date.now();

  constructor(private readonly prisma: PrismaService) {}

  liveness() {
    return {
      status: "ok" as const,
      service: "vitalsgo-api",
      uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
      timestamp: new Date().toISOString(),
    };
  }

  async readiness() {
    const database = await this.checkDatabase();
    const ready = database.status === "up";
    const payload = {
      status: ready ? ("ok" as const) : ("degraded" as const),
      service: "vitalsgo-api",
      checks: { database },
      timestamp: new Date().toISOString(),
    };
    if (!ready) {
      // 503 so orchestrators/load balancers do not route traffic here.
      throw new ServiceUnavailableException(payload);
    }
    return payload;
  }

  private async checkDatabase(): Promise<{ status: "up" | "down"; latencyMs?: number }> {
    const startedAt = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: "up", latencyMs: Date.now() - startedAt };
    } catch {
      // Never surface connection strings or driver internals to callers.
      return { status: "down" };
    }
  }
}
