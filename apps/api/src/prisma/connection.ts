import type { PoolConfig } from 'pg';

/**
 * Connection options for the database address. A database on another machine is always reached
 * with encryption, whatever the address says: `pg` connects in plain text when `sslmode` is
 * missing. The certificate is verified when its authority is given (DATABASE_CA_CERT).
 */
export function connectionOptions(databaseUrl: string, caCert?: string): PoolConfig {
  const url = new URL(databaseUrl);
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return { connectionString: databaseUrl };
  // an sslmode in the address would override the options below
  for (const key of [...url.searchParams.keys()]) if (key.startsWith('ssl')) url.searchParams.delete(key);
  return {
    connectionString: url.toString(),
    ssl: caCert ? { ca: caCert, rejectUnauthorized: true } : { rejectUnauthorized: false },
  };
}
