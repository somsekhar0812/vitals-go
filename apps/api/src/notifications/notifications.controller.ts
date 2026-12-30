import { Body, Controller, Get, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { pageNumber } from "../common/pagination.js";
import { NotificationsService } from "./notifications.service.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };

@ApiTags("Notifications")
@ApiBearerAuth()
@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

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
  @ApiOperation({ summary: "Read email notification preferences" })
  preferences(@Req() request: AuthenticatedRequest) {
    return this.notifications.preferences(request.user.id);
  }

  @Patch("preferences")
  @ApiOperation({ summary: "Turn appointment emails on or off" })
  updatePreferences(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.notifications.updatePreferences(request.user.id, body);
  }
}
