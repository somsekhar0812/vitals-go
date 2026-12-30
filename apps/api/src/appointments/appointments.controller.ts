import {
  Body,
  Controller,
  Get,
  Headers,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedTravelerGuard } from '../accommodation-bookings/authenticated-traveler.guard.js';
import { apiError } from './api-error.js';
import { AppointmentsService } from './appointments.service.js';

export interface RequestWithPrincipal {
  travelerId?: unknown;
  user?: { id?: unknown; sub?: unknown };
}

export function authenticatedPatientId(request: RequestWithPrincipal): string {
  const id = request.travelerId ?? request.user?.id ?? request.user?.sub;
  if (typeof id !== 'string' || !id.trim()) {
    throw apiError(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', 'Authentication is required.');
  }
  return id.trim();
}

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

@Controller('appointments')
@UseGuards(AuthenticatedTravelerGuard)
@ApiTags('Appointments')
@ApiBearerAuth()
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a synthetic appointment request (not provider-confirmed)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['doctorId', 'slotId', 'date'],
      additionalProperties: false,
      properties: {
        doctorId: { type: 'string', format: 'uuid' },
        slotId: { type: 'string', format: 'uuid' },
        date: { type: 'string', format: 'date' },
      },
    },
  })
  create(
    @Req() request: RequestWithPrincipal,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.appointments.create(
      authenticatedPatientId(request),
      body,
      idempotencyKey,
    );
  }

  @Get('me')
  @ApiOperation({ summary: 'List appointment requests for the authenticated traveler' })
  listMine(
    @Req() request: RequestWithPrincipal,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.appointments.listMine(
      authenticatedPatientId(request),
      positiveInteger(page, 1, 100000),
      positiveInteger(limit, 20, 100),
    );
  }

  @Get(':appointmentId')
  @ApiOperation({ summary: 'Get an appointment request owned by the authenticated traveler' })
  getById(
    @Req() request: RequestWithPrincipal,
    @Param('appointmentId') appointmentId: string,
  ) {
    return this.appointments.getById(authenticatedPatientId(request), appointmentId);
  }

  @Post(':appointmentId/cancel')
  @ApiOperation({ summary: 'Cancel a requested or upcoming confirmed appointment owned by the authenticated traveler' })
  cancel(
    @Req() request: RequestWithPrincipal,
    @Param('appointmentId') appointmentId: string,
  ) {
    return this.appointments.cancel(authenticatedPatientId(request), appointmentId);
  }

  @Post(':appointmentId/reschedule')
  @ApiOperation({ summary: 'Move a requested or upcoming confirmed appointment to another slot; a confirmed one returns to requested' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['slotId', 'date'],
      additionalProperties: false,
      properties: {
        slotId: { type: 'string', format: 'uuid' },
        date: { type: 'string', format: 'date' },
      },
    },
  })
  reschedule(
    @Req() request: RequestWithPrincipal,
    @Param('appointmentId') appointmentId: string,
    @Body() body: unknown,
  ) {
    return this.appointments.reschedule(authenticatedPatientId(request), appointmentId, body);
  }
}
