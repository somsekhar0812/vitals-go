import { Module } from '@nestjs/common';
import { AccommodationsModule } from '../accommodations/accommodations.module.js';
import { AccommodationBookingsController } from './accommodation-bookings.controller.js';
import { AccommodationBookingsService } from './accommodation-bookings.service.js';
import { AuthenticatedTravelerGuard } from './authenticated-traveler.guard.js';

@Module({
  imports: [AccommodationsModule],
  controllers: [AccommodationBookingsController],
  providers: [AccommodationBookingsService, AuthenticatedTravelerGuard],
  exports: [AccommodationBookingsService],
})
export class AccommodationBookingsModule {}
