import { describe, expect, it } from 'vitest';
import { isAllowedOrigin } from './cors.js';

describe('browser pages allowed to call the API', () => {
  const web = 'http://localhost:5173';

  it('allows the web app and requests without an Origin', () => {
    expect(isAllowedOrigin(web, web, true)).toBe(true);
    expect(isAllowedOrigin(undefined, web, true)).toBe(true);
    expect(isAllowedOrigin('https://app.example', 'https://app.example, http://localhost:5173', true)).toBe(true);
  });

  it('allows the app opened from the local network only outside production', () => {
    for (const lan of ['http://192.168.1.105:5173', 'http://10.0.0.7:5173', 'http://172.20.1.2:5173']) {
      expect(isAllowedOrigin(lan, web, false)).toBe(true);
      expect(isAllowedOrigin(lan, web, true)).toBe(false);
    }
  });

  it('refuses other sites and ports', () => {
    for (const other of [
      'http://evil.example',
      'http://192.168.1.105:8080',
      'http://172.32.0.1:5173',
      'https://192.168.1.105:5173',
    ]) {
      expect(isAllowedOrigin(other, web, false)).toBe(false);
    }
  });
});
