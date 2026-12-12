import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger("ApiErrorFilter");

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Deliberate, user-safe errors raised via apiError() carry a structured
    // { code, message } body. Surface those verbatim so clients get honest,
    // specific error semantics (e.g. SLOT_UNAVAILABLE vs APPOINTMENT_CONFLICT).
    const structured = this.structuredError(exception);
    if (structured) {
      response.status(statusCode).json({ statusCode, ...structured });
      return;
    }

    // Unexpected or framework errors: log server-side for observability, but
    // return a generic, sanitized payload so internals are never leaked.
    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    }
    const [code, message] = this.safeError(statusCode);
    response.status(statusCode).json({ statusCode, code, message });
  }

  private structuredError(exception: unknown): { code: string; message: string } | null {
    if (!(exception instanceof HttpException)) return null;
    const body = exception.getResponse();
    if (
      body &&
      typeof body === "object" &&
      "code" in body &&
      "message" in body &&
      typeof (body as Record<string, unknown>).code === "string" &&
      typeof (body as Record<string, unknown>).message === "string"
    ) {
      const { code, message } = body as { code: string; message: string };
      return { code, message };
    }
    return null;
  }

  private safeError(statusCode: number): [string, string] {
    switch (statusCode) {
      case HttpStatus.BAD_REQUEST:
        return ["INVALID_REQUEST", "The request is invalid"];
      case HttpStatus.UNAUTHORIZED:
        return ["AUTHENTICATION_REQUIRED", "Authentication is required"];
      case HttpStatus.FORBIDDEN:
        return ["ACCESS_DENIED", "You are not authorized to perform this action"];
      case HttpStatus.NOT_FOUND:
        return ["NOT_FOUND", "The requested resource was not found"];
      case HttpStatus.CONFLICT:
        return ["CONFLICT", "The request conflicts with the current state"];
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ["SERVICE_UNAVAILABLE", "The service is temporarily unavailable"];
      default:
        return ["INTERNAL_ERROR", "The request could not be completed"];
    }
  }
}
