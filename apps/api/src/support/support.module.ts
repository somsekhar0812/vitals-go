import { Body, Controller, Get, Module, Param, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { AuthModule } from "../auth/auth.module.js";
import { requirePlatformAdmin } from "../auth/staff-access.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SupportTicketsController } from "./support-tickets.controller.js";
import { SupportService } from "./support.service.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };

@ApiTags("Platform administration")
@ApiBearerAuth()
@Controller("admin/support-tickets")
export class AdminSupportController {
  constructor(private readonly support: SupportService) {}

  @Get(":ticketId")
  @ApiOperation({ summary: "Read the whole conversation in a support ticket" })
  get(@Req() request: AuthenticatedRequest, @Param("ticketId", UuidParamPipe) id: string) {
    requirePlatformAdmin(request.user);
    return this.support.forAdmin(id);
  }

  @Post(":ticketId/messages")
  @ApiOperation({ summary: "Reply to the traveler and tell them there is a reply" })
  reply(@Req() request: AuthenticatedRequest, @Param("ticketId", UuidParamPipe) id: string, @Body() body: unknown) {
    requirePlatformAdmin(request.user);
    return this.support.adminReply(request.user.id, id, body);
  }
}

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [SupportTicketsController, AdminSupportController],
  providers: [SupportService],
})
export class SupportModule {}
