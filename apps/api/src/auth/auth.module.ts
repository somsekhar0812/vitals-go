import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AuthController } from "./auth.controller.js";
import { AuthGuard } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { RateLimiter } from "../common/rate-limiter.service.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { AccountEmailService } from "./account-email.service.js";

@Module({
  imports: [NotificationsModule],
  controllers: [AuthController],
  providers: [AuthService, RateLimiter, AccountEmailService, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [AuthService, RateLimiter],
})
export class AuthModule {}
