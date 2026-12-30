import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { apiError } from "../appointments/api-error.js";

export const DOWNLOAD_LINK_SECONDS = 60;

/**
 * Private file storage over the S3 API. Cloudflare R2 today; any S3-compatible
 * service later by changing the STORAGE_* settings and copying the objects.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger("Storage");
  private readonly bucket = process.env.STORAGE_BUCKET ?? "";
  private readonly client: S3Client | null;

  constructor() {
    const {
      STORAGE_ENDPOINT: endpoint,
      STORAGE_ACCESS_KEY_ID: accessKeyId,
      STORAGE_SECRET_ACCESS_KEY: secretAccessKey,
    } = process.env;
    if (!endpoint || !accessKeyId || !secretAccessKey || !this.bucket) {
      this.client = null;
      this.logger.warn("Medical file storage is off: set the STORAGE_* settings to turn it on.");
      return;
    }
    this.client = new S3Client({
      endpoint,
      region: process.env.STORAGE_REGION || "auto",
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }

  get configured(): boolean {
    return this.client !== null;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.run((client) =>
      client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType })),
    );
  }

  /** Deleting a missing object succeeds, so a failed delete can be retried safely. */
  async remove(key: string): Promise<void> {
    await this.run((client) => client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key })));
  }

  /** Forces a download, so an uploaded file is never opened as a page. */
  async downloadLink(key: string, fileName: string): Promise<{ url: string; expiresAt: string }> {
    const plain = fileName.replace(/[^A-Za-z0-9._ -]/g, "_");
    const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    const url = await this.run((client) =>
      getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
          ResponseContentDisposition: `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`,
        }),
        { expiresIn: DOWNLOAD_LINK_SECONDS },
      ),
    );
    return { url, expiresAt: new Date(Date.now() + DOWNLOAD_LINK_SECONDS * 1000).toISOString() };
  }

  private async run<T>(work: (client: S3Client) => Promise<T>): Promise<T> {
    if (!this.client) {
      throw apiError(HttpStatus.SERVICE_UNAVAILABLE, "STORAGE_NOT_CONFIGURED", "Medical file storage is not set up on this server yet.");
    }
    try {
      return await work(this.client);
    } catch (error) {
      this.logger.error(`Storage request failed (${error instanceof Error ? error.name : "unknown"}).`);
      throw apiError(HttpStatus.SERVICE_UNAVAILABLE, "STORAGE_UNAVAILABLE", "Medical file storage is not available right now. Please try again.");
    }
  }
}
