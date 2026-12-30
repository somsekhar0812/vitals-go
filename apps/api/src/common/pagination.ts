import { HttpStatus } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";

export function pageNumber(value: string | undefined, fallback: number, maximum: number): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || parsed < 1 || parsed > maximum) {
    throw apiError(HttpStatus.BAD_REQUEST, "INVALID_PAGINATION", "Pagination values are outside the allowed range.");
  }
  return parsed;
}
