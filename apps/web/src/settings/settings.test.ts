import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserDto } from '../api/generated';
import { session } from '../auth/session';
import { fakeApiRoutes, teacherUser } from '../testing/render';

const ana: UserDto = { ...teacherUser, id: 'ana' };
const bia: UserDto = { ...teacherUser, id: 'bia' };
const root = document.documentElement;
const pending = () => JSON.parse(localStorage.getItem('clube.settingsPending') ?? '{}') as object;

/** The app opened now: what it keeps between visits comes from localStorage only. */
async function openApp() {
  vi.resetModules();
  const { settings } = await import('./settings');
  const { session: fresh } = await import('../auth/session');
  return { settings, session: fresh };
}

/** An API with one account; `online: false` fails like a phone without internet. */
function fakeAccount(user: UserDto) {
  const api = { online: true, user, sent: [] as object[] };
  const answer = fakeApiRoutes({
    'GET /users/me': () => [200, api.user],
    'PATCH /users/me/settings': (body) => {
      api.sent.push(body as object);
      api.user = { ...api.user, ...(body as Partial<UserDto>) };
      return [200, api.user];
    },
  });
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) =>
    api.online ? answer(url, init) : Promise.reject(new TypeError('Failed to fetch')),
  );
  return api;
}

describe('settings', () => {
  beforeEach(() => {
    localStorage.clear();
    delete root.dataset.tema;
  });

  it('a change is valid at once, stays after a reload and goes to the account', async () => {
    const api = fakeAccount(ana);
    session.set({ accessToken: 'token', user: ana });
    const { settings } = await openApp();
    settings.change({ theme: 'dark' });
    expect(root.dataset.tema).toBe('escuro');
    await settings.sync();
    expect(api.sent).toEqual([{ theme: 'dark' }]);
    expect(pending()).toEqual({});

    delete root.dataset.tema;
    const again = await openApp();
    expect(again.settings.get()).toMatchObject({ theme: 'dark', soundOn: true });
    expect(root.dataset.tema).toBe('escuro');
    again.settings.change({ theme: 'auto' });
    expect(root.dataset.tema).toBeUndefined();
  });

  it('with nothing waiting, the account wins (changed on another device)', async () => {
    fakeAccount({ ...ana, theme: 'light', soundOn: false });
    localStorage.setItem('clube.settings', JSON.stringify({ theme: 'dark', soundOn: true }));
    session.set({ accessToken: 'token', user: ana });
    const { settings } = await openApp();
    await settings.sync();
    expect(settings.get()).toEqual({ theme: 'light', soundOn: false, unsaved: false });
  });

  it('without internet the choice waits, survives a reload, wins over the account and is sent later', async () => {
    const api = fakeAccount(ana);
    api.online = false;
    session.set({ accessToken: 'token', user: ana });
    const first = await openApp();
    first.settings.change({ soundOn: false });
    await first.settings.sync();
    expect(first.settings.get()).toMatchObject({ soundOn: false, unsaved: true });

    const { settings } = await openApp();
    const stop = settings.connect();
    await settings.sync();
    expect(settings.get()).toMatchObject({ soundOn: false, unsaved: true });
    api.online = true;
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(settings.get().unsaved).toBe(false));
    expect(settings.get().soundOn).toBe(false);
    expect(api.sent).toEqual([{ soundOn: false }]);
    expect(pending()).toEqual({});
    stop();
  });

  it('what one student changed without internet never goes to the account of another', async () => {
    const api = fakeAccount(bia);
    api.online = false;
    session.set({ accessToken: 'token', user: ana });
    const { settings, session: current } = await openApp();
    const stop = settings.connect();
    settings.change({ theme: 'dark' });
    await settings.sync();
    current.clear();
    api.online = true;
    current.set({ accessToken: 'token', user: bia });
    expect(settings.get().theme).toBe('auto');
    await settings.sync();
    expect(api.sent).toEqual([]);
    // Ana comes back: her choice is still there, and goes now
    api.user = ana;
    current.set({ accessToken: 'token', user: ana });
    expect(settings.get().theme).toBe('dark');
    await vi.waitFor(() => expect(api.sent).toEqual([{ theme: 'dark' }]));
    stop();
  });

  it('a newer choice made while the first one is on its way is the one that stays', async () => {
    const api = fakeAccount(ana);
    session.set({ accessToken: 'token', user: ana });
    const { settings } = await openApp();
    settings.change({ theme: 'dark' });
    settings.change({ theme: 'light' });
    await vi.waitFor(() => expect(api.user.theme).toBe('light'));
    await settings.sync();
    expect(settings.get().theme).toBe('light');
    expect(pending()).toEqual({});
  });

  it('a change the API refuses is dropped, and the account is valid again', async () => {
    fakeApiRoutes({
      'GET /users/me': [200, ana],
      'PATCH /users/me/settings': [400, { message: 'no' }],
    });
    session.set({ accessToken: 'token', user: ana });
    const { settings } = await openApp();
    settings.change({ theme: 'dark' });
    await settings.sync();
    expect(settings.get()).toEqual({ theme: 'auto', soundOn: true, unsaved: false });
  });
});
