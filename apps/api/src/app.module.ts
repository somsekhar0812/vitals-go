import { Module } from "@nestjs/common";
import { AccountModule } from "./account/account.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { AppConfigController } from "./config/app-config.controller.js";
import { AppConfigService } from "./config/app-config.service.js";
import { DatabaseModule } from "./database/database.module.js";
import { HealthModule } from "./health/health.module.js";
import { HospitalDoctorsModule } from "./hospital-doctors/hospital-doctors.module.js";
import { MedicalRecordsModule } from "./medical-records/medical-records.module.js";
import { NearbyModule } from "./nearby/nearby.module.js";
import { NotificationsModule } from "./notifications/notifications.module.js";
import { PortalsModule } from "./portals/portals.module.js";
import {
  AccommodationBookingsModule,
  AccommodationsModule,
  AppointmentsModule,
  DoctorsModule,
  HospitalsModule,
} from "./domain-module-registration.js";

@Module({
  imports: [
    DatabaseModule,
    HealthModule,
    NearbyModule,
    AuthModule,
    HospitalsModule,
    DoctorsModule,
    AppointmentsModule,
    AccommodationsModule,
    AccommodationBookingsModule,
    NotificationsModule,
    MedicalRecordsModule,
    AccountModule,
    HospitalDoctorsModule,
    PortalsModule,
  ],
  controllers: [AppConfigController],
  providers: [AppConfigService],
})
export class AppModule {}
