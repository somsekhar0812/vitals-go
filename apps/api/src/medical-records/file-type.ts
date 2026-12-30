export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Reads the file's own signature. The name and type sent by the browser are not trusted. */
export function detectFileType(file: Buffer): { mimeType: string; extension: string } | null {
  if (file.subarray(0, 5).toString("latin1") === "%PDF-") return { mimeType: "application/pdf", extension: "pdf" };
  if (file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mimeType: "image/png", extension: "png" };
  }
  if (file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { mimeType: "image/jpeg", extension: "jpg" };
  return null;
}
