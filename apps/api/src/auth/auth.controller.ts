import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Request, Response } from "express";
import type { AuthenticatedPrincipal } from "./auth.guard.js";
import { AccountEmailService } from "./account-email.service.js";
import { AuthService } from "./auth.service.js";
import { Public } from "./public.decorator.js";
import { clearCookie, deliverSession, saveCookie, websiteCookie } from "./session-cookie.js";

interface AuthenticatedRequest extends Request {
  user: AuthenticatedPrincipal;
}

/** Behind an unknown proxy every caller looks the same, so per-client limits need TRUST_PROXY_HOPS. */
function clientIp(request: Request): string | undefined {
  return Number(process.env.TRUST_PROXY_HOPS) > 0 ? request.ip : undefined;
}

@ApiTags("Authentication and profile")
@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly accountEmail: AccountEmailService,
  ) {}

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
  async register(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return deliverSession(request.headers, response, await this.auth.register(body, clientIp(request)));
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
        code: { type: "string", description: "Two-step sign-in code or recovery code; send it when the answer is TWO_FACTOR_REQUIRED" },
      },
    },
  })
  @ApiResponse({ status: 429, description: "Too many failed sign-ins for this email" })
  async login(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return deliverSession(request.headers, response, await this.auth.login(body, clientIp(request)));
  }

  @ApiBearerAuth()
  @Post("auth/session/cookie")
  @HttpCode(200)
  @ApiOperation({ summary: "Move a website sign-in saved by an older version into a cookie that scripts cannot read" })
  moveToCookie(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1];
    if (!token || !websiteCookie(request.headers)) {
      throw new BadRequestException({ code: "VALIDATION_ERROR", message: "Send the saved sign-in from a VitalsGo website." });
    }
    saveCookie(request.headers, response, token);
    return { success: true };
  }

  @Public()
  @Post("auth/password/forgot")
  @HttpCode(202)
  @ApiOperation({ summary: "Email a password reset link; the answer never reveals whether the account exists" })
  @ApiBody({ schema: { type: "object", required: ["email"], properties: { email: { type: "string", format: "email" } } } })
  forgotPassword(@Body() body: unknown) {
    return this.accountEmail.forgotPassword(body);
  }

  @Public()
  @Post("auth/password/reset")
  @HttpCode(200)
  @ApiOperation({ summary: "Set a new password with an emailed link and sign out every device" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["token", "password"],
      properties: { token: { type: "string" }, password: { type: "string", minLength: 12, maxLength: 128 } },
    },
  })
  resetPassword(@Body() body: unknown) {
    return this.accountEmail.resetPassword(body);
  }

  @ApiBearerAuth()
  @Post("auth/password/change")
  @HttpCode(200)
  @ApiOperation({ summary: "Change the password and sign out other devices" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["currentPassword", "newPassword"],
      properties: { currentPassword: { type: "string" }, newPassword: { type: "string", minLength: 12, maxLength: 128 } },
    },
  })
  changePassword(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.accountEmail.changePassword(request.user.id, request.user.sessionId, body);
  }

  @ApiBearerAuth()
  @Post("auth/email/verification")
  @HttpCode(200)
  @ApiOperation({ summary: "Send the signed-in user a new email verification link" })
  requestVerification(@Req() request: AuthenticatedRequest) {
    return this.accountEmail.requestVerification(request.user.id);
  }

  @Public()
  @Post("auth/email/verify")
  @HttpCode(200)
  @ApiOperation({ summary: "Confirm an email address with an emailed link" })
  @ApiBody({ schema: { type: "object", required: ["token"], properties: { token: { type: "string" } } } })
  verifyEmail(@Body() body: unknown) {
    return this.accountEmail.verify(body);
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
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.logout(request.user.id, request.user.sessionId);
    clearCookie(request.headers, response);
    return result;
  }
}
