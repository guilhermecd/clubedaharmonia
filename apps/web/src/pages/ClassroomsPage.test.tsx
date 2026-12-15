import { ptBR } from '@clube/i18n';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

const C = ptBR.classrooms;
const classroom = (id: string, name: string, inviteCode: string, createdAt: string, extra: object = {}) => ({
  id,
  schoolId: 'sc1',
  name,
  inviteCode,
  maxAccidentals: 7,
  createdAt,
  studentCount: 0,
  currentAssignment: null,
  ...extra,
});
const schools: [number, unknown] = [200, [{ id: 'sc1', name: 'Escola', role: 'owner' }]];
const list = [
  classroom('c1', 'Coral infantil', 'LA2W8M', '2026-08-12T12:00:00.000Z', { studentCount: 26 }),
  classroom('c2', 'Musicalização A', 'SQL3XB', '2026-10-05T12:00:00.000Z', {
    studentCount: 22,
    currentAssignment: { stage: 'T1', dueDate: '2026-12-10', overdue: true },
  }),
  // 22h30 of 27/11 in São Paulo
  classroom('c3', 'Teoria 1', 'M24K7P', '2026-11-28T01:30:00.000Z', {
    studentCount: 18,
    currentAssignment: { stage: 'T2', dueDate: '2026-12-20', overdue: false },
  }),
];
const names = () => screen.getAllByRole('rowheader').map((h) => h.textContent);
const count = () => screen.getAllByRole('status')[0];

describe('Turmas', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: teacherUser });
    fakeApiRoutes({ 'GET /schools': schools, 'GET /classrooms': [200, list] });
  });

  it('lists the classes, newest first, with students, code, task and date', async () => {
    renderAt('/teacher/classrooms');
    const table = await screen.findByRole('table', { name: C.title });
    expect(names()).toEqual(['Teoria 1', 'Musicalização A', 'Coral infantil']);
    expect(count()).toHaveTextContent('3 turmas');
    const [, first, second, third] = within(table).getAllByRole('row');
    for (const text of ['18', 'M24K7P', 'T2 até 20/12', '27/11/2026']) expect(first).toHaveTextContent(text);
    expect(within(second!).getByText('T1 venceu em 10/12')).toHaveClass('bg-parcial');
    expect(third).toHaveTextContent('Sem tarefa');
    expect(within(first!).getByRole('button', { name: 'Copiar o código M24K7P' })).toBeInTheDocument();
    expect(within(first!).getByRole('link', { name: 'Abrir a turma Teoria 1' })).toHaveAttribute(
      'href',
      '/teacher/classrooms/c3',
    );
  });

  it('searches by name or by code; with nothing found, says what to do', async () => {
    renderAt('/teacher/classrooms');
    const search = await screen.findByRole('searchbox', { name: C.search });
    await userEvent.type(search, 'musicalizacao');
    expect(names()).toEqual(['Musicalização A']);
    expect(count()).toHaveTextContent('1 turma');
    await userEvent.clear(search);
    await userEvent.type(search, 'la2w');
    expect(names()).toEqual(['Coral infantil']);
    await userEvent.type(search, 'x');
    expect(screen.getByText(C.notFound)).toBeInTheDocument();
    expect(screen.getByText(ptBR.search.notFoundHelp)).toBeInTheDocument();
    expect(count()).toHaveTextContent('Nenhuma turma');
    await userEvent.keyboard('{Escape}');
    expect(names()).toHaveLength(3);
  });

  it('with no classes yet, asks for the first one, with no search', async () => {
    fakeApiRoutes({ 'GET /schools': schools, 'GET /classrooms': [200, []] });
    renderAt('/teacher/classrooms');
    expect(await screen.findByText(ptBR.teacherHome.noClassrooms)).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: ptBR.teacherHome.newClassroom })).toBeInTheDocument();
  });

  it('says so when the list does not load', async () => {
    fakeApiRoutes({ 'GET /schools': schools, 'GET /classrooms': [500, {}] });
    renderAt('/teacher/classrooms');
    expect(await screen.findByRole('alert', {}, { timeout: 10_000 })).toHaveTextContent(ptBR.errors.generic);
  }, 12_000);
});
