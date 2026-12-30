import { inflateSync } from "node:zlib";

/** Things a report never needs and a harmful PDF often uses. */
const ACTIVE = /\/(?:JavaScript|JS|Launch|EmbeddedFiles?|RichMedia|SubmitForm|ImportData)(?![A-Za-z0-9])/;
const MAX_UNPACKED = 20 * 1024 * 1024;

/**
 * A basic check that always runs. It finds scripts, commands and attached files,
 * also inside packed object lists. It is not a virus scan.
 */
export function pdfProblem(file: Buffer): "ACTIVE" | "LOCKED" | null {
  const raw = file.toString("latin1");
  let outside = "";
  let position = 0;
  let unpacked = 0;
  const found = (text: string) => ACTIVE.test(plainNames(text));
  const start = /stream\r?\n/g;
  for (let match = start.exec(raw); match; match = start.exec(raw)) {
    const end = raw.indexOf("endstream", start.lastIndex);
    if (end === -1) break;
    const before = raw.slice(position, match.index);
    outside += before;
    const settings = plainNames(before.slice(before.lastIndexOf("obj") + 3));
    if (/\/ObjStm(?![A-Za-z0-9])/.test(settings)) {
      try {
        const text = inflateSync(file.subarray(start.lastIndex, end), { maxOutputLength: MAX_UNPACKED - unpacked, finishFlush: 2 }).toString("latin1");
        unpacked += text.length;
        if (found(text)) return "ACTIVE";
      } catch {
        // An object list that cannot be read could hide anything.
        if (!/\/Encrypt(?![A-Za-z0-9])/.test(plainNames(raw.slice(end)) + settings)) return "ACTIVE";
      }
    } else if (!settings.includes("/Filter") && found(raw.slice(start.lastIndex, end))) return "ACTIVE";
    position = end;
    start.lastIndex = end + "endstream".length;
  }
  outside += raw.slice(position);
  if (found(outside)) return "ACTIVE";
  return /\/Encrypt(?![A-Za-z0-9])/.test(plainNames(outside)) ? "LOCKED" : null;
}

/** PDF names can be disguised: /J#61vaScript means /JavaScript. */
function plainNames(text: string): string {
  return text.replace(/#([0-9a-fA-F]{2})/g, (_all, code: string) => String.fromCharCode(parseInt(code, 16)));
}
