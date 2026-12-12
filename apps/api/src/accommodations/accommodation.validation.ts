import { BadRequestException } from '@nestjs/common';

export function validateStayDates(
  checkIn: string,
  checkOut: string,
  today = new Date(),
): void {
  if (!isCalendarDate(checkIn) || !isCalendarDate(checkOut)) {
    throw new BadRequestException({
      code: 'INVALID_STAY_DATES',
      message: 'Check-in and check-out must be valid dates in YYYY-MM-DD format.',
    });
  }

  const start = toUtcDay(checkIn);
  const end = toUtcDay(checkOut);
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );

  if (start < todayUtc || end <= start) {
    throw new BadRequestException({
      code: 'INVALID_STAY_DATES',
      message: 'Check-in must not be in the past and check-out must be later.',
    });
  }
}

export function validateGuestCount(guests: number): void {
  if (!Number.isInteger(guests) || guests < 1 || guests > 16) {
    throw new BadRequestException({
      code: 'INVALID_GUEST_COUNT',
      message: 'Guest count must be a whole number between 1 and 16.',
    });
  }
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function toUtcDay(value: string): number {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}
