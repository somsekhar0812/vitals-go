import {
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import {
  AccommodationAvailabilityQueryDto,
  parseAccommodationAvailabilityQuery,
  parseSearchAccommodationsQuery,
  SearchAccommodationsQueryDto,
} from './accommodations.dto.js';
import { AccommodationsService } from './accommodations.service.js';

@Controller('accommodations')
@Public()
@ApiTags('Accommodations')
export class AccommodationsController {
  constructor(private readonly accommodations: AccommodationsService) {}

  @Get()
  @ApiOperation({ summary: 'Search synthetic accommodation listings' })
  @ApiQuery({
    name: 'destination',
    required: false,
    schema: { type: 'string', maxLength: 100 },
  })
  @ApiQuery({ name: 'q', required: false, schema: { type: 'string', maxLength: 100 } })
  @ApiQuery({
    name: 'category',
    required: false,
    enum: ['hotel', 'hostel', 'guesthouse'],
  })
  @ApiQuery({ name: 'checkIn', required: false, schema: { type: 'string', format: 'date' } })
  @ApiQuery({ name: 'checkOut', required: false, schema: { type: 'string', format: 'date' } })
  @ApiQuery({
    name: 'guests',
    required: false,
    schema: { type: 'integer', minimum: 1, maximum: 16 },
  })
  @ApiQuery({ name: 'page', required: false, schema: { type: 'integer', minimum: 1 } })
  @ApiQuery({
    name: 'limit',
    required: false,
    schema: { type: 'integer', minimum: 1, maximum: 100 },
  })
  search(@Query() query: unknown) {
    return this.accommodations.search(parseSearchAccommodationsQuery(query));
  }

  @Get(':propertyId/availability')
  @ApiOperation({ summary: 'Get synthetic, non-authoritative availability preview' })
  @ApiQuery({ name: 'checkIn', required: true, schema: { type: 'string', format: 'date' } })
  @ApiQuery({ name: 'checkOut', required: true, schema: { type: 'string', format: 'date' } })
  @ApiQuery({
    name: 'guests',
    required: true,
    schema: { type: 'integer', minimum: 1, maximum: 16 },
  })
  getAvailability(
    @Param('propertyId') propertyId: string,
    @Query() query: unknown,
  ) {
    const parsed: AccommodationAvailabilityQueryDto =
      parseAccommodationAvailabilityQuery(query);
    return this.accommodations.getAvailability(propertyId, parsed);
  }

  @Get(':propertyId')
  @ApiOperation({ summary: 'Get one synthetic accommodation listing' })
  getById(@Param('propertyId') propertyId: string) {
    return this.accommodations.getById(propertyId);
  }
}
