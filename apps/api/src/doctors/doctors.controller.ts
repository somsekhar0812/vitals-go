import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { apiError } from '../appointments/api-error.js';
import { Public } from '../auth/public.decorator.js';
import { UuidFilterPipe, UuidParamPipe } from '../common/uuid.pipe.js';
import { DoctorsService } from './doctors.service.js';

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

@Controller()
@Public()
@ApiTags('Doctors and specialties')
export class DoctorsController {
  constructor(private readonly doctors: DoctorsService) {}

  @Get('specialties')
  @ApiOperation({ summary: 'List synthetic specialties' })
  specialties(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.doctors.listSpecialties({
      q,
      page: positiveInteger(page, 1, 100000),
      limit: positiveInteger(limit, 20, 100),
    });
  }

  @Get('doctors')
  @ApiOperation({ summary: 'Search synthetic doctor profiles' })
  search(
    @Query('q') q?: string,
    @Query('specialtyId', UuidFilterPipe) specialtyId?: string,
    @Query('hospitalId', UuidFilterPipe) hospitalId?: string,
    @Query('city') city?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.doctors.search({
      q,
      specialtyId,
      hospitalId,
      city,
      page: positiveInteger(page, 1, 100000),
      limit: positiveInteger(limit, 20, 100),
    });
  }

  @Get('doctors/:doctorId')
  @ApiOperation({ summary: 'Get one synthetic doctor profile' })
  getById(@Param('doctorId', UuidParamPipe) doctorId: string) {
    return this.doctors.getById(doctorId);
  }

  @Get('doctors/:doctorId/slots')
  @ApiOperation({ summary: 'List synthetic appointment slots for a date' })
  slots(
    @Param('doctorId', UuidParamPipe) doctorId: string,
    @Query('date') date?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    if (!date) {
      throw apiError(HttpStatus.BAD_REQUEST, 'DATE_REQUIRED', 'A date in YYYY-MM-DD format is required.');
    }
    return this.doctors.getSlots(
      doctorId,
      date,
      positiveInteger(page, 1, 100000),
      positiveInteger(limit, 20, 100),
    );
  }
}
