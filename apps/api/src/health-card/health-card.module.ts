import { Body, Controller, Delete, Get, HttpCode, Module, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { Public } from "../auth/public.decorator.js";
import { HealthCardService } from "./health-card.service.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };

@ApiTags("Health card")
@Controller("health-card")
export class HealthCardController {
  constructor(private readonly cards: HealthCardService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create a 15-minute QR code that shows only the chosen details; replaces any earlier one" })
  @ApiBody({ schema: { type: "object", required: ["fields"], properties: { fields: { type: "array", items: { type: "string", enum: ["dateOfBirth", "language", "emergencyContact"] } } } } })
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.cards.create(request.user.id, body);
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: "See whether a QR code is active and how often it was opened" })
  status(@Req() request: AuthenticatedRequest) {
    return this.cards.status(request.user.id);
  }

  @Delete()
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Stop the QR code now" })
  stop(@Req() request: AuthenticatedRequest) {
    return this.cards.stop(request.user.id);
  }

  @Public()
  @Post("open")
  @HttpCode(200)
  @ApiOperation({ summary: "Show the details behind a scanned QR code" })
  @ApiBody({ schema: { type: "object", required: ["token"], properties: { token: { type: "string" } } } })
  open(@Body() body: unknown) {
    return this.cards.open(body);
  }
}

@Module({ controllers: [HealthCardController], providers: [HealthCardService] })
export class HealthCardModule {}
