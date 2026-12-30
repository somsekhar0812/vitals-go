import { Module } from "@nestjs/common";
import { MailService } from "./mail.service.js";
import { NotificationsController } from "./notifications.controller.js";
import { PushService } from "./push.service.js";
import { NotificationsService } from "./notifications.service.js";

@Module({
  controllers: [NotificationsController],
  providers: [MailService, PushService, NotificationsService],
  exports: [MailService, NotificationsService],
})
export class NotificationsModule {}
