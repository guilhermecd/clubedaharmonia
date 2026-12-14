import argon2 from 'argon2';

/**
 * Cost of each hash: the OWASP recommendation for argon2id (19 MiB, 2 passes, 1 thread). The
 * library's default (64 MiB, 3 passes, 4 threads) made a whole class logging in at the same
 * time wait many seconds on a small server. Guessing a PIN is stopped by the account lock.
 */
// type 2 is argon2id (the library does not type its own constant for this option)
const COST = { type: 2 as const, memoryCost: 19_456, timeCost: 2, parallelism: 1 };

/** Hash of a password or PIN, the only form in which they are stored. */
export function hashSecret(secret: string): Promise<string> {
  return argon2.hash(secret, COST);
}

/** Checks a password or PIN. Each hash carries its own cost, so older ones keep working. */
export function verifySecret(hash: string, secret: string): Promise<boolean> {
  return argon2.verify(hash, secret);
}
