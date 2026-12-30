export type AccountMode = "register" | "signin";

export function validateAccountInput(mode: AccountMode, fullName: string, email: string, password: string) {
  if (mode === "register" && (fullName.trim().length < 2 || fullName.trim().length > 120)) {
    return "Enter a name between 2 and 120 characters.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
  if (password.length < 12 || password.length > 128) return "Password must be between 12 and 128 characters.";
  return null;
}

/** True when the password was right and the server now wants a code. */
export function needsCode(error: unknown): boolean {
  return error !== null && typeof error === "object" && "code" in error && ["TWO_FACTOR_REQUIRED", "TWO_FACTOR_INCORRECT"].includes(String(error.code));
}

export function accountErrorMessage(error: unknown) {
  if (needsCode(error)) return (error as Error).message;
  if (error && typeof error === "object" && "statusCode" in error) {
    const statusCode = (error as { statusCode: number }).statusCode;
    if (statusCode === 409) return "An account already exists for these details. Try signing in instead.";
    if (statusCode === 401) return "Email or password is incorrect.";
  }
  return error instanceof Error ? error.message : "We could not complete that request. Check your connection and try again.";
}
