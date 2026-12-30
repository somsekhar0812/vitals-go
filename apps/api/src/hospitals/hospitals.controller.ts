import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { apiError } from '../appointments/api-error.js';
import { Public } from '../auth/public.decorator.js';
import { UuidFilterPipe, UuidParamPipe } from '../common/uuid.pipe.js';
import { HospitalsService } from './hospitals.service.js';

function positiveInteger(value: string | undefined, fallback: number, maximum: number) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) {
    throw apiError(HttpStatus.BAD_REQUEST, 'INVALID_PAGINATION', 'Pagination values must be positive integers.');
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw apiError(HttpStatus.BAD_REQUEST, 'INVALID_PAGINATION', 'Pagination values are outside the allowed range.');
  }
  return parsed;
}

@Controller('hospitals')
@Public()
@ApiTags('Hospitals')
export class HospitalsController {
  constructor(private readonly hospitals: HospitalsService) {}

  @Get()
  @ApiOperation({ summary: 'Search synthetic hospital listings' })
  search(
    @Query('city') city?: string,
    @Query('specialtyId', UuidFilterPipe) specialtyId?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.hospitals.search({
      city,
      specialtyId,
      q,
      page: positiveInteger(page, 1, 100000),
      limit: positiveInteger(limit, 20, 100),
    });
  }

  @Get(':hospitalId')
  @ApiOperation({ summary: 'Get one synthetic hospital listing' })
  getById(@Param('hospitalId', UuidParamPipe) hospitalId: string) {
    return this.hospitals.getById(hospitalId);
  }

  @Get(':hospitalId/doctors')
  @ApiOperation({ summary: 'List synthetic doctors at a hospital' })
  doctors(
    @Param('hospitalId', UuidParamPipe) hospitalId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.hospitals.listDoctors(
      hospitalId,
      positiveInteger(page, 1, 100000),
      positiveInteger(limit, 20, 100),
    );
  }

  @Get(':hospitalId/services')
  @ApiOperation({ summary: 'List synthetic hospital services' })
  services(
    @Param('hospitalId', UuidParamPipe) hospitalId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.hospitals.listServices(
      hospitalId,
      positiveInteger(page, 1, 100000),
      positiveInteger(limit, 20, 100),
    );
  }
}
