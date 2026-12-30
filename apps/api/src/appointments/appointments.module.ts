import { Module } from '@nestjs/common';
import { DoctorsModule } from '../doctors/doctors.module.js';
import { AuthenticatedTravelerGuard } from '../accommodation-bookings/authenticated-traveler.guard.js';
import { AppointmentsController } from './appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [DoctorsModule, NotificationsModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AuthenticatedTravelerGuard],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
