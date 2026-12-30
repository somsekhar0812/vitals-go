import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Request } from "express";
import type { AuthenticatedPrincipal } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { Public } from "./public.decorator.js";

interface AuthenticatedRequest extends Request {
  user: AuthenticatedPrincipal;
}

@ApiTags("Authentication and profile")
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("auth/register")
  @ApiOperation({ summary: "Register a traveler account and create a session" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["email", "password", "fullName"],
      additionalProperties: false,
      properties: {
        email: { type: "string", format: "email" },
        phone: { type: "string", pattern: "^\\\\+?[1-9]\\\\d{7,14}$" },
        password: { type: "string", minLength: 12, maxLength: 128 },
        fullName: { type: "string", minLength: 2, maxLength: 120 },
        language: { type: "string", example: "en" },
      },
    },
  })
  register(@Body() body: unknown) {
    return this.auth.register(body);
  }

  @Public()
  @Post("auth/login")
  @ApiOperation({
    summary: "Authenticate a traveler or provisioned staff account",
  })
  @ApiBody({
    schema: {
      type: "object",
      required: ["email", "password"],
      additionalProperties: false,
      properties: {
        email: { type: "string", format: "email" },
        password: { type: "string", minLength: 12, maxLength: 128 },
      },
    },
  })
  @ApiResponse({ status: 429, description: "Too many failed sign-ins for this email" })
  login(@Body() body: unknown) {
    return this.auth.login(body);
  }

  @Get("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Read the authenticated traveler's profile" })
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.auth.getProfile(request.user.id);
  }

  @Patch("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update the authenticated traveler's profile" })
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    return this.auth.updateProfile(request.user.id, body);
  }

  @Post("auth/logout")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Revoke the current session token" })
  logout(@Req() request: AuthenticatedRequest) {
    return this.auth.logout(request.user.id, request.user.sessionId);
  }
}
