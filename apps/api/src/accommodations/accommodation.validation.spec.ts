import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { validateStayDates } from './accommodation.validation.js';

describe('validateStayDates', () => {
  const today = new Date('2030-01-01T12:00:00.000Z');

  it('accepts a future stay with checkout after check-in', () => {
    expect(() =>
      validateStayDates('2030-02-01', '2030-02-03', today),
    ).not.toThrow();
  });

  it.each([
    ['2030-02-30', '2030-03-02'],
    ['2030-02-01', '2030-02-01'],
    ['2030-02-03', '2030-02-01'],
    ['2029-12-31', '2030-01-02'],
  ])('rejects invalid dates %s to %s', (checkIn, checkOut) => {
    expect(() => validateStayDates(checkIn, checkOut, today)).toThrow(
      BadRequestException,
    );
  });
});
