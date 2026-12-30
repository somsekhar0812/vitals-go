import { Injectable, Logger } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";

export type MailResult = "SENT" | "SKIPPED" | "FAILED";

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];
// Sample accounts use reserved domains that can never receive mail.
const RESERVED_DOMAIN = /(?:\.(?:test|example|invalid|localhost)|@(?:.+\.)?example\.(?:com|net|org))$/i;

@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");
  private readonly transport: Transporter | null;
  private readonly from = process.env.MAIL_FROM ?? "";
  private readonly isLocal: boolean;

  constructor() {
    const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass } = process.env;
    const port = Number(process.env.SMTP_PORT || 587);
    this.isLocal = LOCAL_HOSTS.includes(host ?? "");
    if (!host || !this.from) {
      this.transport = null;
      this.logger.warn("Email is off: set SMTP_HOST and MAIL_FROM to turn it on.");
      return;
    }
    this.transport = createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && !this.isLocal,
      auth: user ? { user, pass } : undefined,
      connectionTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  get configured(): boolean {
    return this.transport !== null;
  }

  /** Never throws and never logs the address or message, which may be private. */
  async send(to: string, subject: string, text: string): Promise<MailResult> {
    if (!this.transport || (RESERVED_DOMAIN.test(to) && !this.isLocal)) return "SKIPPED";
    try {
      await this.transport.sendMail({ from: this.from, to: { name: "", address: to }, subject, text });
      return "SENT";
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "UNKNOWN";
      this.logger.error(`Email could not be sent (${code}).`);
      return "FAILED";
    }
  }
}
