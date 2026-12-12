import { BadRequestException } from '@nestjs/common';
import { validateStayDates } from './accommodation.validation.js';

export type AccommodationCategory = 'hotel' | 'hostel' | 'guesthouse';

export interface SearchAccommodationsQueryDto {
  destination?: string;
  q?: string;
  category?: AccommodationCategory;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  page: number;
  limit: number;
}

export interface AccommodationAvailabilityQueryDto {
  checkIn: string;
  checkOut: string;
  guests: number;
}

export function parseSearchAccommodationsQuery(
  input: unknown,
): SearchAccommodationsQueryDto {
  const query = asObject(input, 'Search parameters are invalid.');
  rejectUnknownKeys(
    query,
    ['destination', 'q', 'category', 'checkIn', 'checkOut', 'guests', 'page', 'limit'],
  );

  const checkIn = optionalString(query.checkIn, 'checkIn', 10);
  const checkOut = optionalString(query.checkOut, 'checkOut', 10);
  if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
    throw invalidInput('INVALID_STAY_DATES', 'Provide both check-in and check-out dates.');
  }
  if (checkIn && checkOut) {
    validateStayDates(checkIn, checkOut);
  }

  const category = optionalString(query.category, 'category', 20);
  if (
    category !== undefined &&
    !['hotel', 'hostel', 'guesthouse'].includes(category)
  ) {
    throw invalidInput('VALIDATION_ERROR', 'Accommodation filters are invalid.');
  }

  return {
    destination: optionalString(query.destination, 'destination', 100),
    q: optionalString(query.q, 'q', 100),
    category: category as AccommodationCategory | undefined,
    checkIn,
    checkOut,
    guests:
      query.guests === undefined
        ? undefined
        : parseInteger(query.guests, 1, 1, 16, 'guests'),
    page: parseInteger(query.page, 1, 1, 100000, 'page'),
    limit: parseInteger(query.limit, 20, 1, 100, 'limit'),
  };
}

export function parseAccommodationAvailabilityQuery(
  input: unknown,
): AccommodationAvailabilityQueryDto {
  const query = asObject(input, 'Availability parameters are invalid.');
  rejectUnknownKeys(query, ['checkIn', 'checkOut', 'guests']);
  const checkIn = requiredString(query.checkIn, 'checkIn', 10);
  const checkOut = requiredString(query.checkOut, 'checkOut', 10);
  validateStayDates(checkIn, checkOut);
  return {
    checkIn,
    checkOut,
    guests: parseInteger(query.guests, 1, 1, 16, 'guests'),
  };
}

function asObject(input: unknown, message: string): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw invalidInput('VALIDATION_ERROR', message);
  }
  return input as Record<string, unknown>;
}

function rejectUnknownKeys(
  input: Record<string, unknown>,
  allowedKeys: string[],
): void {
  if (Object.keys(input).some((key) => !allowedKeys.includes(key))) {
    throw invalidInput('VALIDATION_ERROR', 'Request parameters are invalid.');
  }
}

function optionalString(
  value: unknown,
  field: string,
  maximumLength: number,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (
    typeof value !== 'string' ||
    value.length > maximumLength ||
    value.trim().length === 0
  ) {
    throw invalidInput('VALIDATION_ERROR', `The ${field} parameter is invalid.`);
  }
  return value.trim();
}

function requiredString(
  value: unknown,
  field: string,
  maximumLength: number,
): string {
  const result = optionalString(value, field, maximumLength);
  if (!result) {
    throw invalidInput('VALIDATION_ERROR', `The ${field} parameter is required.`);
  }
  return result;
}

function parseInteger(
  value: unknown,
  fallback: number,
  minimum: number,
  maximum: number,
  field: string,
): number {
  if (value === undefined) {
    return fallback;
  }
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    (typeof value === 'string' && !/^\d+$/.test(value))
  ) {
    throw invalidInput('VALIDATION_ERROR', `The ${field} parameter is invalid.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw invalidInput('VALIDATION_ERROR', `The ${field} parameter is invalid.`);
  }
  return parsed;
}

function invalidInput(code: string, message: string): BadRequestException {
  return new BadRequestException({ code, message });
}
