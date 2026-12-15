import { ptBR } from '@clube/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { session } from '../../auth/session';
import { fakeApiRoutes, renderAt, teacherUser } from '../../testing/render';

const M = ptBR.teacherMenu;
const classroom = (id: string, name: string) => ({
  id,
  schoolId: 'sc1',
  name,
  inviteCode: 'K7MPQ3',
  maxAccidentals: 7,
  createdAt: '2026-12-01T12:00:00.000Z',
  studentCount: 0,
  currentAssignment: null,
});
const one = classroom('c1', 'Teoria 1');
const two = classroom('c2', 'Teoria 2');
const routes = {
  'GET /schools': [200, [{ id: 'sc1', name: 'Escola', role: 'owner' }]] as [number, unknown],
  'GET /classrooms': [200, [one, two]] as [number, unknown],
  'GET /classrooms/c1': [200, one] as [number, unknown],
  'GET /classrooms/c2': [200, two] as [number, unknown],
  'GET /classrooms/c1/trail': [200, { stages: [], students: [] }] as [number, unknown],
};
const menu = () => within(screen.getByRole('navigation', { name: M.label }));
/** The five places, without the logo. */
const places = () => within(menu().getByRole('list')).getAllByRole('link');
const href = (name: string) => menu().getByRole('link', { name }).getAttribute('href');

describe('the account menu', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: teacherUser });
    fakeApiRoutes(routes);
  });
  const accountButton = () => screen.getByRole('button', { name: 'Conta: Prof. Ana' });

  it('opens with who is in, moves with the arrows, and Esc closes it and gives the focus back', async () => {
    const user = userEvent.setup();
    renderAt('/teacher');
    expect(accountButton()).toHaveAttribute('aria-expanded', 'false');
    await user.click(accountButton());
    expect(accountButton()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('ana@test.local')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: ptBR.settings.title })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: ptBR.common.logout })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: ptBR.settings.title })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(accountButton()).toHaveFocus();
  });

  it('closes with a click outside', async () => {
    const user = userEvent.setup();
    renderAt('/teacher');
    await user.click(accountButton());
    await user.click(screen.getByRole('heading', { level: 1 }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('Configurações comes back to the same screen; Sair ends the session', async () => {
    const user = userEvent.setup();
    const router = renderAt('/teacher/classrooms/c1/trail?stage=T2');
    await user.click(accountButton());
    await user.click(screen.getByRole('menuitem', { name: ptBR.settings.title }));
    expect(router.state.location.pathname).toBe('/settings');
    await user.click(screen.getByRole('link', { name: ptBR.common.back }));
    expect(router.state.location.pathname + router.state.location.search).toBe('/teacher/classrooms/c1/trail?stage=T2');

    await user.click(accountButton());
    await user.click(screen.getByRole('menuitem', { name: ptBR.common.logout }));
    expect(session.get()).toBeNull();
    expect(await screen.findByText(ptBR.home.tagline)).toBeInTheDocument();
  });
});

describe('the current classroom', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: teacherUser });
    fakeApiRoutes(routes);
  });

  it('with none yet, Tarefas and Relatórios lead to the list of classrooms', async () => {
    renderAt('/teacher');
    expect(places().map((a) => a.getAttribute('aria-label'))).toEqual([
      M.home,
      M.classrooms,
      M.assignments,
      M.trails,
      M.reports,
    ]);
    expect(href(M.trails)).toBe('/teacher/trails');
    for (const name of [M.classrooms, M.assignments, M.reports]) expect(href(name)).toBe('/teacher/classrooms');
    expect(menu().getByRole('link', { name: M.home })).toHaveAttribute('aria-current', 'page');
  });

  it('is the one on screen, then the last one opened, saved as an id only', async () => {
    const router = renderAt('/teacher/classrooms/c1/trail');
    expect(await screen.findByRole('link', { name: 'Teoria 1' })).toHaveAttribute('href', '/teacher/classrooms/c1');
    expect(href(M.assignments)).toBe('/teacher/classrooms/c1/assignments');
    expect(href(M.reports)).toBe('/teacher/classrooms/c1#weekly-report');
    expect(menu().getByRole('link', { name: M.classrooms })).toHaveAttribute('aria-current', 'page');
    expect(localStorage.getItem('clube.classroom')).toBe('c1');

    await userEvent.click(menu().getByRole('link', { name: M.home }));
    expect(router.state.location.pathname).toBe('/teacher');
    expect(href(M.assignments)).toBe('/teacher/classrooms/c1/assignments');
    // the saved classroom never wins over the one on screen
    await router.navigate('/teacher/classrooms/c2');
    await waitFor(() => expect(localStorage.getItem('clube.classroom')).toBe('c2'));
    expect(href(M.assignments)).toBe('/teacher/classrooms/c2/assignments');
  });

  it('the logo goes back to the start, from the menu and from the drawer', async () => {
    const user = userEvent.setup();
    const router = renderAt('/teacher/classrooms/c1/trail');
    await user.click(menu().getByRole('link', { name: M.logo }));
    expect(router.state.location.pathname).toBe('/teacher');

    await router.navigate('/teacher/classrooms/c1/trail');
    await screen.findByRole('heading', { level: 1, name: ptBR.teaching.trail.title });
    await user.click(screen.getByRole('button', { name: M.open }));
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: M.logo }));
    expect(router.state.location.pathname).toBe('/teacher');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('its name is in the bar, except on its own page, where it is the title', async () => {
    const router = renderAt('/teacher/classrooms/c1/trail');
    const bar = within(screen.getByRole('banner'));
    expect(await bar.findByRole('link', { name: 'Teoria 1' })).toHaveAttribute('href', '/teacher/classrooms/c1');
    await router.navigate('/teacher/classrooms/c1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Teoria 1' })).toBeInTheDocument();
    expect(bar.queryByRole('link', { name: 'Teoria 1' })).not.toBeInTheDocument();
  });

  it('Configurações keeps the menu, and "back" returns to the screen before it', async () => {
    const user = userEvent.setup();
    const router = renderAt('/teacher/classrooms/c1/trail');
    for (let i = 0; i < 2; i++) {
      await user.click(screen.getByRole('button', { name: 'Conta: Prof. Ana' }));
      await user.click(screen.getByRole('menuitem', { name: ptBR.settings.title }));
    }
    expect(await screen.findByRole('heading', { level: 1, name: ptBR.settings.title })).toBeInTheDocument();
    expect(places()).toHaveLength(5);
    expect(href(M.assignments)).toBe('/teacher/classrooms/c1/assignments');
    await user.click(screen.getByRole('link', { name: ptBR.common.back }));
    expect(router.state.location.pathname).toBe('/teacher/classrooms/c1/trail');
  });

  it('forgets a classroom that is gone or belongs to another teacher', async () => {
    localStorage.setItem('clube.classroom', 'other');
    renderAt('/teacher/classrooms');
    await waitFor(() => expect(href(M.assignments)).toBe('/teacher/classrooms'));
    expect(localStorage.getItem('clube.classroom')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: ptBR.classrooms.title })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Teoria 2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: ptBR.teacherHome.newClassroom })).toBeInTheDocument();
  });

  it.each([
    ['/teacher/classrooms', M.classrooms],
    ['/teacher/classrooms/new', M.classrooms],
    ['/teacher/classrooms/c1', M.classrooms],
    ['/teacher/classrooms/c1#weekly-report', M.reports],
    ['/teacher/classrooms/c1/assignments', M.assignments],
    ['/teacher/classrooms/c1/assignments/new', M.assignments],
    ['/teacher/classrooms/c1/trail', M.classrooms],
    ['/teacher/classrooms/c1/try/T2.3', M.classrooms],
    ['/teacher/trails', M.trails],
    ['/teacher/trails/try/T2.3', M.trails],
    ['/teacher/classrooms/c1/students/s1', M.reports],
  ])('%s marks %s', (path, name) => {
    renderAt(path);
    const marked = places().filter((a) => a.getAttribute('aria-current') === 'page');
    expect(marked.map((a) => a.getAttribute('aria-label'))).toEqual([name]);
  });
});
