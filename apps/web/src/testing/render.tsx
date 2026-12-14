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

/** A fake answer: fixed, or computed from the request body. */
type FakeRoute = [number, unknown] | ((body: unknown) => [number, unknown]);

/** Fake API answering by "METHOD /path" (path without the base URL). Unknown routes answer 404. */
export function fakeApiRoutes(routes: Record<string, FakeRoute>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${new URL(url).pathname}`;
    const route = routes[key];
    const requestBody: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    const [status, body] =
      typeof route === 'function' ? route(requestBody) : (route ?? [404, { message: `no fake route for ${key}` }]);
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
  theme: 'auto',
  soundOn: true,
} as const;
