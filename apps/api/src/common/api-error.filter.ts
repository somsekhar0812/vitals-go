import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const [code, message] = this.safeError(statusCode);

    response.status(statusCode).json({ statusCode, code, message });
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
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ["SERVICE_UNAVAILABLE", "The service is temporarily unavailable"];
      default:
        return ["INTERNAL_ERROR", "The request could not be completed"];
    }
  }
}
