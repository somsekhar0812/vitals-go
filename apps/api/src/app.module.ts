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
import { HealthCardModule } from "./health-card/health-card.module.js";
import { ReviewsModule } from "./reviews/reviews.module.js";
import { SupportModule } from "./support/support.module.js";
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
    HealthCardModule,
    ReviewsModule,
    SupportModule,
    PortalsModule,
  ],
  controllers: [AppConfigController],
  providers: [AppConfigService],
})
export class AppModule {}
