import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { authenticatedPatientId } from './appointments.controller.js';

describe('appointment authentication context', () => {
  it('requires an authenticated principal and accepts the verified subject id', () => {
    expect(() => authenticatedPatientId({})).toThrow(HttpException);
    expect(authenticatedPatientId({ user: { sub: 'patient-1' } })).toBe(
      'patient-1',
    );
  });
});
