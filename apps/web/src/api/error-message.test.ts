import { describe, expect, it } from 'vitest';
import { errorMessageKey } from './error-message';
import { ApiError } from './http';

describe('errorMessageKey', () => {
  it('uses the meaning the form gives to each status', () => {
    expect(errorMessageKey(new ApiError(409, 'x'), { 409: 'errors.emailTaken' })).toBe('errors.emailTaken');
  });

  it('has defaults for invalid data, locked account, network and unknown errors', () => {
    expect(errorMessageKey(new ApiError(400, 'x'))).toBe('errors.invalidData');
    expect(errorMessageKey(new ApiError(429, 'x'))).toBe('errors.locked');
    expect(errorMessageKey(new TypeError('Failed to fetch'))).toBe('errors.network');
    expect(errorMessageKey(new ApiError(500, 'x'))).toBe('errors.generic');
  });
});
