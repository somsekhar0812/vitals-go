export type Grant = {
  id: string;
  hospital: { name: string } | null;
  purpose: string;
  status: string;
  expiresAt: string | null;
  revokedAt: string | null;
  documents: { id: string; title: string }[];
};
export type Access = { action: string; documentTitle: string | null; at: string };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function sharingStatusText(grant: Pick<Grant, "status" | "purpose" | "expiresAt" | "revokedAt">): string {
  if (grant.status === "revoked") return `${grant.purpose} · stopped${grant.revokedAt ? ` ${when(grant.revokedAt)}` : ""}`;
  if (grant.status === "expired") return `${grant.purpose} · ended${grant.expiresAt ? ` ${when(grant.expiresAt)}` : ""}`;
  return `${grant.purpose} · shared until ${grant.expiresAt ? when(grant.expiresAt) : "you stop it"}`;
}

export function accessText(access: Access): string {
  return `${access.action === "downloaded" ? `Downloaded ${access.documentTitle ?? "a document"}` : "Viewed the list"} · ${when(access.at)}`;
}
