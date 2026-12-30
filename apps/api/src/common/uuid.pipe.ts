import { HttpStatus, Injectable, PipeTransform } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Route IDs: a malformed ID cannot match a record, so it is a 404, not a database error. */
@Injectable()
export class UuidParamPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!UUID.test(value)) {
      throw apiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "The requested resource was not found");
    }
    return value;
  }
}

/** Optional ID filters in the query string. Missing or blank means "no filter". */
@Injectable()
export class UuidFilterPipe implements PipeTransform<unknown, string | undefined> {
  transform(value: unknown): string | undefined {
    if (value === undefined || value === "") return undefined;
    if (typeof value !== "string" || !UUID.test(value)) {
      throw apiError(HttpStatus.BAD_REQUEST, "INVALID_ID", "The ID filter is invalid.");
    }
    return value;
  }
}
