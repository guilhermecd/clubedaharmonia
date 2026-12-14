import { describe, expect, it } from 'vitest';
import { connectionOptions } from './connection.js';

describe('database connection', () => {
  const remote = 'postgresql://user:secret@db.example:5432/postgres';

  it('keeps the local database as it is', () => {
    const url = 'postgresql://clube:clube@localhost:5433/clube';
    expect(connectionOptions(url)).toEqual({ connectionString: url });
  });

  it('always encrypts the connection to another machine', () => {
    for (const url of [remote, `${remote}?sslmode=disable`, `${remote}?sslmode=require`]) {
      expect(connectionOptions(url)).toEqual({ connectionString: remote, ssl: { rejectUnauthorized: false } });
    }
  });

  it('verifies the certificate when its authority is known', () => {
    expect(connectionOptions(remote, 'CERT').ssl).toEqual({ ca: 'CERT', rejectUnauthorized: true });
  });
});
