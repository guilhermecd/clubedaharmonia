import { E2E_API_URL } from '../../playwright.config';

/**
 * Runs once, after the servers start and before any test: the API of the tests must reach its
 * database. `/health` answers 200 even with the database down, so the servers alone don't show it;
 * without this check a broken database turns into hundreds of failing tests instead of one clear error.
 */
export default async function globalSetup(): Promise<void> {
  const response = await fetch(`${E2E_API_URL}/health`);
  const body = (await response.json()) as { database?: string };
  if (!response.ok || body.database !== 'ok')
    throw new Error(
      `The API of the tests can't use its database: /health answered ${response.status} ${JSON.stringify(body)}`,
    );
}
