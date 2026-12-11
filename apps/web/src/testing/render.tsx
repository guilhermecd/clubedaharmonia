import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '../App';
import { routes } from '../router';

/** Renders the whole app at a path, with a fresh in-memory router and providers. */
export function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

/** Replaces fetch with a fake API answering the given status and body. */
export function fakeApi(status: number, body: unknown) {
  const fetchMock = vi.fn(
    async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Fake API answering by "METHOD /path" (path without the base URL). Unknown routes answer 404. */
export function fakeApiRoutes(routes: Record<string, [number, unknown]>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${new URL(url).pathname}`;
    const [status, body] = routes[key] ?? [404, { message: `no fake route for ${key}` }];
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export const teacherUser = {
  id: 't1',
  kind: 'teacher',
  name: 'Ana',
  nickname: null,
  email: 'ana@test.local',
  instrument: null,
  noteNaming: 'solfege',
  chordStyle: 'brazilian',
  colorblindMode: false,
} as const;
