import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { AdminPortalController } from "./admin-portal.controller.js";
import { PropertyPortalController } from "./property-portal.controller.js";
import { ProviderPortalController } from "./provider-portal.controller.js";

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [
    ProviderPortalController,
    PropertyPortalController,
    AdminPortalController,
  ],
})
export class PortalsModule {}
