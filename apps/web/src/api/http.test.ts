import { describe, expect, it } from 'vitest';
import { apiUrl } from './http';

describe('address of the API', () => {
  it('keeps the configured address on the computer itself', () => {
    expect(apiUrl('http://localhost:3000', 'localhost')).toBe('http://localhost:3000');
    expect(apiUrl('https://api.clubedaharmonia.com/', 'app.clubedaharmonia.com')).toBe(
      'https://api.clubedaharmonia.com',
    );
  });

  it('accepts a path on the address of the page itself', () => {
    expect(apiUrl('/api', 'app.clubedaharmonia.com')).toBe('/api');
  });

  it('a phone on the same Wi-Fi reaches the API on the computer that served the page', () => {
    expect(apiUrl('http://localhost:3000', '192.168.1.105')).toBe('http://192.168.1.105:3000');
  });
});
