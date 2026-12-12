import { BadRequestException } from '@nestjs/common';
import {
  validateGuestCount,
  validateStayDates,
} from '../accommodations/accommodation.validation.js';

export interface CreateAccommodationBookingDto {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export interface AccommodationBookingListQueryDto {
  page: number;
  limit: number;
}

export function parseCreateAccommodationBooking(
  input: unknown,
): CreateAccommodationBookingDto {
  const body = asObject(input);
  rejectUnknownKeys(body, ['propertyId', 'checkIn', 'checkOut', 'guests']);
  const propertyId = requiredString(body.propertyId, 'propertyId', 100);
  const checkIn = requiredString(body.checkIn, 'checkIn', 10);
  const checkOut = requiredString(body.checkOut, 'checkOut', 10);
  const guests = parseInteger(body.guests, 1, 16, 'guests');
  validateStayDates(checkIn, checkOut);
  validateGuestCount(guests);
  return { propertyId, checkIn, checkOut, guests };
}

export function parseAccommodationBookingListQuery(
  input: unknown,
): AccommodationBookingListQueryDto {
  const query = asObject(input);
  rejectUnknownKeys(query, ['page', 'limit']);
  // page/limit are optional (Swagger: required: false); default when absent.
  return {
    page: query.page === undefined ? 1 : parseInteger(query.page, 1, 100000, 'page'),
    limit: query.limit === undefined ? 20 : parseInteger(query.limit, 1, 100, 'limit'),
  };
}

function asObject(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw invalidInput('Request data is invalid.');
  }
  return input as Record<string, unknown>;
}

function rejectUnknownKeys(
  input: Record<string, unknown>,
  allowedKeys: string[],
): void {
  if (Object.keys(input).some((key) => !allowedKeys.includes(key))) {
    throw invalidInput('Request data is invalid.');
  }
}

function requiredString(
  value: unknown,
  field: string,
  maximumLength: number,
): string {
  if (
    typeof value !== 'string' ||
    value.trim().length === 0 ||
    value.length > maximumLength
  ) {
    throw invalidInput(`The ${field} field is invalid.`);
  }
  return value.trim();
}

function parseInteger(
  value: unknown,
  minimum: number,
  maximum: number,
  field: string,
): number {
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    (typeof value === 'string' && !/^\d+$/.test(value))
  ) {
    throw invalidInput(`The ${field} field is invalid.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw invalidInput(`The ${field} field is invalid.`);
  }
  return parsed;
}

function invalidInput(message: string): BadRequestException {
  return new BadRequestException({ code: 'VALIDATION_ERROR', message });
}
