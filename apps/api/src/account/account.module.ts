import { Body, Controller, Get, HttpCode, Module, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { AuthModule } from "../auth/auth.module.js";
import { MedicalRecordsModule } from "../medical-records/medical-records.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { AccountDeletionService } from "./account-deletion.service.js";
import { DataExportService } from "./data-export.service.js";

@ApiTags("Authentication and profile")
@ApiBearerAuth()
@Controller("me")
export class AccountController {
  constructor(
    private readonly deletion: AccountDeletionService,
    private readonly exports: DataExportService,
  ) {}

  @Get("export")
  @ApiOperation({ summary: "Get a copy of the signed-in traveler's data, without the medical files" })
  export(@Req() request: { user: AuthenticatedPrincipal }) {
    return this.exports.copy(request.user.id);
  }

  @Post("delete")
  @HttpCode(200)
  @ApiOperation({ summary: "Permanently delete the signed-in traveler's account, files and personal details" })
  @ApiBody({ schema: { type: "object", required: ["password"], properties: { password: { type: "string" } } } })
  delete(@Req() request: { user: AuthenticatedPrincipal }, @Body() body: unknown) {
    return this.deletion.deleteAccount(request.user, body);
  }
}

@Module({
  imports: [AuthModule, MedicalRecordsModule, NotificationsModule],
  controllers: [AccountController],
  providers: [AccountDeletionService, DataExportService],
})
export class AccountModule {}
