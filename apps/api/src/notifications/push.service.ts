import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service.js";

const SEND_URL = "https://exp.host/--/api/v2/push/send";
const TOKEN = /^Expo(?:nent)?PushToken\[[\w-]{10,100}\]$/;
const MAX_DEVICES = 10;

export type PushTopic = "appointment" | "support";
/**
 * Shown on lock screens and passed through Expo, Google and Apple, so it never
 * names a hospital, doctor, time or person. The details are inside the app.
 */
const TEXT: Record<PushTopic, string> = {
  appointment: "There is an update to one of your appointments. Open VitalsGo to see it.",
  support: "VitalsGo support replied to you. Open VitalsGo to read it.",
};

@Injectable()
export class PushService {
  private readonly logger = new Logger("Push");

  constructor(private readonly prisma: PrismaService) {}

  /** Tied to this sign-in, so notifications stop when the person signs out. */
  async register(userId: string, sessionId: string, input: unknown): Promise<{ registered: true }> {
    const token = input && typeof input === "object" ? (input as Record<string, unknown>).token : undefined;
    if (typeof token !== "string" || !TOKEN.test(token)) {
      throw new BadRequestException({ code: "VALIDATION_ERROR", message: "The phone notification address is invalid." });
    }
    await this.prisma.pushDevice.upsert({ where: { token }, create: { token, userId, sessionId }, update: { userId, sessionId } });
    const extra = await this.prisma.pushDevice.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, skip: MAX_DEVICES, select: { id: true } });
    if (extra.length) await this.prisma.pushDevice.deleteMany({ where: { id: { in: extra.map(({ id }) => id) } } });
    return { registered: true };
  }

  async send(userId: string, topic: PushTopic): Promise<"SENT" | "SKIPPED" | "FAILED"> {
    const devices = await this.prisma.pushDevice.findMany({
      where: { userId, session: { revokedAt: null, expiresAt: { gt: new Date() } } },
      select: { token: true },
    });
    if (devices.length === 0) return "SKIPPED";
    try {
      const response = await fetch(SEND_URL, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(devices.map(({ token }) => ({ to: token, title: "VitalsGo", body: TEXT[topic], data: { topic }, sound: "default", channelId: "updates" }))),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { data } = (await response.json()) as { data?: Array<{ status?: string; details?: { error?: string } }> };
      const results = Array.isArray(data) ? data : [];
      const gone = devices.filter((_device, index) => results[index]?.details?.error === "DeviceNotRegistered");
      if (gone.length) await this.prisma.pushDevice.deleteMany({ where: { token: { in: gone.map(({ token }) => token) } } });
      return results.some((result) => result.status === "ok") ? "SENT" : "FAILED";
    } catch (error) {
      this.logger.error(`Phone notification could not be sent (${error instanceof Error ? error.message : "unknown"}).`);
      return "FAILED";
    }
  }
}
