import { Body, Controller, Get, HttpCode, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "./auth.guard.js";
import { TwoFactorService } from "./two-factor.service.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };
const text = { type: "string" };

@ApiTags("Authentication and profile")
@ApiBearerAuth()
@Controller("me/two-factor")
export class TwoFactorController {
  constructor(private readonly twoFactor: TwoFactorService) {}

  @Get()
  @ApiOperation({ summary: "Read whether two-step sign-in is on" })
  status(@Req() request: AuthenticatedRequest) {
    return this.twoFactor.status(request.user.id);
  }

  @Post("setup")
  @HttpCode(200)
  @ApiOperation({ summary: "Create a secret and QR drawing for an authenticator app" })
  @ApiBody({ schema: { type: "object", required: ["password"], properties: { password: text } } })
  setup(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.twoFactor.setup(request.user.id, body);
  }

  @Post("enable")
  @HttpCode(200)
  @ApiOperation({ summary: "Turn on two-step sign-in with a correct code; returns recovery codes once" })
  @ApiBody({ schema: { type: "object", required: ["code"], properties: { code: text } } })
  enable(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.twoFactor.enable(request.user.id, request.user.sessionId, body);
  }

  @Post("disable")
  @HttpCode(200)
  @ApiOperation({ summary: "Turn off two-step sign-in with the password and a code" })
  @ApiBody({ schema: { type: "object", required: ["password", "code"], properties: { password: text, code: text } } })
  disable(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.twoFactor.disable(request.user.id, body);
  }
}
