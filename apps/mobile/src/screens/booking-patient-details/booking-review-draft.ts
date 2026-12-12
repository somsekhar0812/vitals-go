let visitReasonDraft: string | null = null;

export function saveVisitReasonDraft(value: string): void {
  visitReasonDraft = value.trim();
}

export function readVisitReasonDraft(): string | null {
  return visitReasonDraft;
}

export function clearVisitReasonDraft(): void {
  visitReasonDraft = null;
}
