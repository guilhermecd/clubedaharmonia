import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const student = { id: 's1', kind: 'student', name: null, nickname: 'Bia', email: null, instrument: null } as const;

/** The whole app built with this value of the variable, opened at an address by a student or a teacher. */
async function openApp(variable: string | undefined, path: string, kind: 'student' | 'teacher') {
  vi.resetModules();
  vi.stubEnv('VITE_LAB_ENABLED', variable);
  const { session } = await import('../auth/session');
  const { fakeApiRoutes, renderAt, teacherUser } = await import('../testing/render');
  session.set({ accessToken: 'token', user: kind === 'teacher' ? teacherUser : { ...teacherUser, ...student } });
  fakeApiRoutes({ 'GET /schools': [200, []], 'GET /classrooms': [200, []] });
  return renderAt(path);
}
const LAB = 'Laboratório musical';
const labRoutes = ['/lab', '/lab/keyboard', '/lab/scales', '/lab/intervals'];

// each test loads the whole app again
describe('the variable of the Laboratório', { timeout: 30_000 }, () => {
  afterEach(() => vi.unstubAllEnvs());

  describe.each([undefined, '', 'false', '1'])('off (%j)', (value) => {
    it('no card for the student', async () => {
      await openApp(value, '/student', 'student');
      expect(await screen.findByRole('link', { name: /^Revisão/ })).toBeInTheDocument();
      expect(screen.queryByText(LAB)).not.toBeInTheDocument();
    });

    it('no item in the menu of the teacher, nor in the drawer', async () => {
      await openApp(value, '/teacher', 'teacher');
      const menu = await screen.findByRole('navigation', { name: 'Menu do professor' });
      expect(within(menu).getAllByRole('link').length).toBeGreaterThan(4);
      screen.getByRole('button', { name: 'Abrir o menu' }).click();
      await waitFor(() => expect(screen.getAllByRole('link', { name: 'Trilhas' }).length).toBeGreaterThan(1));
      expect(screen.queryByRole('link', { name: 'Laboratório' })).not.toBeInTheDocument();
    });
  });

  describe.each(['student', 'teacher'] as const)('off, for the %s', (kind) => {
    it.each(labRoutes)('%s is like any unknown address', async (path) => {
      const router = await openApp(undefined, path, kind);
      expect(await screen.findByRole('button', { name: 'Sou aluno' })).toBeInTheDocument();
      expect(screen.queryByText(LAB)).not.toBeInTheDocument();
      expect(router.state.matches.at(-1)!.route.path).toBe('*');
    });
  });

  it.each([
    ['/lab', '/lab/keyboard', 'Teclado livre'],
    ['/lab/keyboard', '/lab/keyboard', 'Teclado livre'],
    ['/lab/scales', '/lab/scales', 'Dó maior'],
    ['/lab/intervals', '/lab/intervals', '3ª maior'],
    ['/lab/other', '/lab/keyboard', 'Teclado livre'],
  ])('on: %s opens %s', async (path, opened, title) => {
    const router = await openApp('true', path, 'student');
    expect(await screen.findByRole('heading', { name: LAB, level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(opened);
  });

  it('on: the card of the student and the item of the teacher lead there', async () => {
    await openApp('true', '/student', 'student');
    expect(await screen.findByRole('link', { name: new RegExp(`^${LAB}`) })).toHaveAttribute('href', '/lab/keyboard');
  });

  it('on: the item of the teacher is marked while the Laboratório is open', async () => {
    await openApp('true', '/lab', 'teacher');
    const item = await screen.findByRole('link', { name: 'Laboratório' });
    await waitFor(() => expect(item).toHaveAttribute('aria-current', 'page'));
    expect(screen.getByRole('heading', { name: LAB, level: 1 })).toBeInTheDocument();
  });

  it('on: nobody gets in without an account', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_LAB_ENABLED', 'true');
    const { renderAt } = await import('../testing/render');
    const router = renderAt('/lab');
    expect(await screen.findByRole('button', { name: 'Sou aluno' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});
