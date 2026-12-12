import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  parseAccommodationBookingListQuery,
  parseCreateAccommodationBooking,
} from './accommodation-bookings.dto.js';
import { AccommodationBookingsService } from './accommodation-bookings.service.js';
import { AuthenticatedTravelerGuard } from './authenticated-traveler.guard.js';

interface AuthenticatedRequest {
  travelerId: string;
}

@Controller('accommodation-bookings')
@UseGuards(AuthenticatedTravelerGuard)
@ApiTags('Accommodation bookings')
@ApiBearerAuth()
export class AccommodationBookingsController {
  constructor(private readonly bookings: AccommodationBookingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a synthetic reservation request (not property-confirmed)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['propertyId', 'checkIn', 'checkOut', 'guests'],
      additionalProperties: false,
      properties: {
        propertyId: { type: 'string', maxLength: 100 },
        checkIn: { type: 'string', format: 'date' },
        checkOut: { type: 'string', format: 'date' },
        guests: { type: 'integer', minimum: 1, maximum: 16 },
      },
    },
  })
  create(
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    return this.bookings.create(
      request.travelerId,
      parseCreateAccommodationBooking(body),
    );
  }

  @Get('me')
  @ApiOperation({ summary: 'List reservation requests for the authenticated traveler' })
  @ApiQuery({ name: 'page', required: false, schema: { type: 'integer', minimum: 1 } })
  @ApiQuery({
    name: 'limit',
    required: false,
    schema: { type: 'integer', minimum: 1, maximum: 100 },
  })
  listMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: unknown,
  ) {
    const pagination = parseAccommodationBookingListQuery(query);
    return this.bookings.listForTraveler(
      request.travelerId,
      pagination.page,
      pagination.limit,
    );
  }

  @Get(':bookingId')
  @ApiOperation({ summary: 'Get a reservation request owned by the authenticated traveler' })
  getMine(
    @Req() request: AuthenticatedRequest,
    @Param('bookingId') bookingId: string,
  ) {
    return this.bookings.getForTraveler(request.travelerId, bookingId);
  }
}
