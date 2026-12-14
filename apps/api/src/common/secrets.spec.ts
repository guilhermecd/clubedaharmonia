import argon2 from 'argon2';
import { describe, expect, it } from 'vitest';
import { hashSecret, verifySecret } from './secrets.js';

describe('passwords and PINs', () => {
  it('accepts only the right secret, and never stores it', async () => {
    const hash = await hashSecret('1234');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await verifySecret(hash, '1234')).toBe(true);
    expect(await verifySecret(hash, '4321')).toBe(false);
  });

  it('still accepts hashes made with the previous cost', async () => {
    expect(await verifySecret(await argon2.hash('1234'), '1234')).toBe(true);
  });
});
