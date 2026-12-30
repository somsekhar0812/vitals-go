import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { connect } from "node:net";
import { apiError } from "../appointments/api-error.js";

const TIMEOUT_MS = 30_000;
const CHUNK = 64 * 1024;

/**
 * Checks files with a ClamAV server that you run on a private network. Files are
 * never sent to an outside scanning company. Off until CLAMAV_HOST is set; once
 * set, a file that cannot be scanned is not accepted.
 */
@Injectable()
export class VirusScanner {
  private readonly logger = new Logger("VirusScanner");
  private readonly host = process.env.CLAMAV_HOST ?? "";
  private readonly port = Number(process.env.CLAMAV_PORT || 3310);

  get configured(): boolean {
    return this.host !== "";
  }

  /** Returns when the file was scanned, or null when no scanner is connected. */
  async check(file: Buffer): Promise<Date | null> {
    if (!this.configured) return null;
    let answer: string;
    try {
      answer = await this.ask(file);
    } catch (error) {
      this.logger.error(`Virus scan failed (${error instanceof Error ? error.message : "unknown"}).`);
      throw this.unavailable();
    }
    if (answer === "stream: OK") return new Date();
    if (answer.endsWith(" FOUND")) {
      this.logger.warn("A file was refused by the virus scanner.");
      throw apiError(HttpStatus.BAD_REQUEST, "FILE_UNSAFE", "This file was not added because the virus scanner found a problem in it.");
    }
    this.logger.error("The virus scanner gave an unexpected answer.");
    throw this.unavailable();
  }

  private ask(file: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = connect(this.port, this.host);
      let answer = "";
      socket.setTimeout(TIMEOUT_MS, () => socket.destroy(new Error("timeout")));
      socket.on("error", reject);
      socket.on("data", (data) => (answer += data.toString("latin1")));
      socket.on("close", () => (answer ? resolve(answer.replace(/\0/g, "").trim()) : reject(new Error("no answer"))));
      socket.on("connect", () => {
        socket.write("zINSTREAM\0");
        for (let at = 0; at < file.length; at += CHUNK) {
          const part = file.subarray(at, at + CHUNK);
          const size = Buffer.alloc(4);
          size.writeUInt32BE(part.length);
          socket.write(size);
          socket.write(part);
        }
        socket.write(Buffer.alloc(4));
      });
    });
  }

  private unavailable() {
    return apiError(HttpStatus.SERVICE_UNAVAILABLE, "SCANNER_UNAVAILABLE", "Files cannot be checked for viruses right now. Please try again later.");
  }
}
