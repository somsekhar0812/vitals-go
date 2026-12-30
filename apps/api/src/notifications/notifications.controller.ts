import { Body, Controller, Get, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { pageNumber } from "../common/pagination.js";
import { PushService } from "./push.service.js";
import { NotificationsService } from "./notifications.service.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };

@ApiTags("Notifications")
@ApiBearerAuth()
@Controller("notifications")
export class NotificationsController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  @Post("devices")
  @ApiOperation({ summary: "Send notifications to this phone while it stays signed in" })
  registerDevice(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.push.register(request.user.id, request.user.sessionId, body);
  }

  @Get()
  @ApiOperation({ summary: "List the authenticated user's notifications" })
  list(@Req() request: AuthenticatedRequest, @Query("page") page?: string, @Query("limit") limit?: string) {
    return this.notifications.list(request.user.id, pageNumber(page, 1, 100_000), pageNumber(limit, 20, 100));
  }

  @Post("read")
  @ApiOperation({ summary: "Mark all of the authenticated user's notifications as read" })
  markAllRead(@Req() request: AuthenticatedRequest) {
    return this.notifications.markAllRead(request.user.id);
  }

  @Get("preferences")
  @ApiOperation({ summary: "Read email and phone notification preferences" })
  preferences(@Req() request: AuthenticatedRequest) {
    return this.notifications.preferences(request.user.id);
  }

  @Patch("preferences")
  @ApiOperation({ summary: "Turn appointment emails or phone notifications on or off" })
  updatePreferences(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.notifications.updatePreferences(request.user.id, body);
  }
}
