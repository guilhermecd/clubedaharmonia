import { ptBR } from '@clube/i18n';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

const school = { id: 'sc1', name: 'Escola', role: 'owner' };
const classroom = {
  id: '11111111-1111-4111-8111-111111111111',
  schoolId: 'sc1',
  name: 'Teoria 1',
  inviteCode: 'K7MPQ3',
  maxAccidentals: 7,
  createdAt: '2026-12-01T12:00:00.000Z',
  studentCount: 2,
  currentAssignment: null,
};

describe('teacher dashboard', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: teacherUser as never }));

  it('asks a new teacher to create the school first', async () => {
    const fetchMock = fakeApiRoutes({
      'GET /schools': [200, []],
      'GET /classrooms': [200, []],
      'POST /schools': [201, school],
    });
    renderAt('/teacher');
    await userEvent.type(await screen.findByLabelText(ptBR.createSchool.name), 'Escola');
    expect(screen.queryByRole('link', { name: ptBR.teacherHome.newClassroom })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: ptBR.createSchool.submit }));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/schools$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('lists the classrooms, each one leading to its page', async () => {
    fakeApiRoutes({ 'GET /schools': [200, [school]], 'GET /classrooms': [200, [classroom]] });
    renderAt('/teacher');
    const link = await screen.findByRole('link', { name: /Teoria 1/ });
    expect(link).toHaveAttribute('href', `/teacher/classrooms/${classroom.id}`);
    expect(screen.getByRole('link', { name: ptBR.teacherHome.newClassroom })).toHaveAttribute(
      'href',
      '/teacher/classrooms/new',
    );
  });

  it('creates a classroom with the allowed keys and opens it', async () => {
    const fetchMock = fakeApiRoutes({
      'GET /schools': [200, [school]],
      'POST /classrooms': [201, classroom],
      [`GET /classrooms/${classroom.id}`]: [200, classroom],
      [`GET /classrooms/${classroom.id}/students`]: [200, []],
    });
    const router = renderAt('/teacher/classrooms/new');
    await userEvent.type(await screen.findByLabelText(ptBR.createClassroom.name), 'Teoria 1');
    await userEvent.selectOptions(screen.getByLabelText(ptBR.createClassroom.maxAccidentals), '2');
    await userEvent.click(screen.getByRole('button', { name: ptBR.createClassroom.submit }));

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/classrooms$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ schoolId: 'sc1', name: 'Teoria 1', maxAccidentals: 2 }),
      }),
    );
    expect(await screen.findByTestId('invite-code')).toHaveTextContent('K7MPQ3');
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${classroom.id}`);
  });

  const students = [
    { studentId: 's1', nickname: 'Lia', joinedAt: '2026-12-11T10:00:00.000Z', lastActivityAt: null },
    {
      studentId: 's2',
      nickname: 'Téo',
      joinedAt: '2026-12-12T10:00:00.000Z',
      lastActivityAt: '2026-12-14T13:00:00.000Z',
    },
  ];

  it('gives a student a new PIN only after confirming, and keeps it on screen until noted', async () => {
    const user = userEvent.setup();
    const fetchMock = fakeApiRoutes({
      [`GET /classrooms/${classroom.id}`]: [200, classroom],
      [`GET /classrooms/${classroom.id}/students`]: [200, students],
      [`POST /classrooms/${classroom.id}/students/s1/reset-pin`]: [201, { pin: '5823' }],
    });
    renderAt(`/teacher/classrooms/${classroom.id}`);
    const button = await screen.findByRole('button', { name: 'Novo PIN para Lia' });
    await user.click(button);
    const dialog = within(screen.getByRole('dialog', { name: ptBR.classroom.resetPin }));
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringMatching(/\/reset-pin$/), expect.anything());
    expect(dialog.getByRole('button', { name: ptBR.classroom.confirm })).toHaveFocus();
    await user.tab({ shift: true });
    expect(dialog.getByRole('button', { name: ptBR.classroom.cancel })).toHaveFocus();

    await user.click(dialog.getByRole('button', { name: ptBR.classroom.confirm }));
    expect(await dialog.findByRole('status')).toHaveTextContent('Novo PIN de Lia: 5823');
    expect(dialog.getByRole('button', { name: ptBR.classroom.pinNoted })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('lists the students, last to join first, with their last activity, and finds them by nickname', async () => {
    fakeApiRoutes({
      [`GET /classrooms/${classroom.id}`]: [200, classroom],
      [`GET /classrooms/${classroom.id}/students`]: [200, students],
    });
    renderAt(`/teacher/classrooms/${classroom.id}`);
    const table = within(await screen.findByRole('table', { name: ptBR.classroom.students }));
    const names = () => table.getAllByRole('rowheader').map((h) => h.textContent);
    expect(names()).toEqual(['Téo', 'Lia']);
    expect(table.getAllByRole('row')[1]).toHaveTextContent('14/12/2026');
    expect(table.getAllByRole('row')[2]).toHaveTextContent('ainda não jogou');
    expect(table.getByRole('link', { name: 'Téo' })).toHaveAttribute(
      'href',
      `/teacher/classrooms/${classroom.id}/students/s2`,
    );
    await userEvent.type(screen.getByRole('searchbox', { name: ptBR.classroom.search }), 'teo');
    expect(names()).toEqual(['Téo']);
    expect(screen.getByText('1 aluno')).toBeInTheDocument();
  });

  it('says so when the classroom does not exist or belongs to someone else', async () => {
    fakeApiRoutes({});
    renderAt(`/teacher/classrooms/${classroom.id}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(ptBR.classroom.notFound);
  });

  const week = (overrides: object) => ({
    weekStart: '2026-12-14',
    weekEnd: '2026-12-20',
    enrolledCount: 3,
    studiedCount: 2,
    averageMinutes: 14,
    hasAnyAnswer: true,
    hardestNotes: [{ note: { letter: 'C', accidental: 0, octave: 4 }, answers: 17, wrong: 7, errorPercent: 41 }],
    students: [
      {
        studentId: 's3',
        nickname: 'Caio',
        daysPlayed: [false, false, false, false, false, false, false],
        completedRounds: 0,
        correctPercent: null,
        weakestNote: null,
        lastPlayedOn: null,
        lastPlayedDaysAgo: null,
      },
      {
        studentId: 's1',
        nickname: 'Lia',
        daysPlayed: [true, false, true, false, false, false, false],
        completedRounds: 2,
        correctPercent: 62,
        weakestNote: { letter: 'E', accidental: 0, octave: 4 },
        lastPlayedOn: '2026-12-16',
        lastPlayedDaysAgo: 0,
      },
    ],
    ...overrides,
  });
  const withReport = (report: object) =>
    fakeApiRoutes({
      [`GET /classrooms/${classroom.id}`]: [200, classroom],
      [`GET /classrooms/${classroom.id}/students`]: [200, []],
      [`GET /classrooms/${classroom.id}/weekly-report`]: [200, report],
    });

  it("shows the class's week: numbers, where it gets stuck and one row per student", async () => {
    withReport(week({}));
    renderAt(`/teacher/classrooms/${classroom.id}`);
    expect(await screen.findByRole('heading', { name: 'Esta semana' })).toBeInTheDocument();
    expect(screen.getByText('Semana de 14 a 20 de dezembro')).toBeInTheDocument();
    expect(screen.getByText('Estudaram nesta semana').parentElement).toHaveTextContent('2de 3');
    expect(screen.getByText('Tempo médio por aluno que estudou').parentElement).toHaveTextContent('14min na semana');
    expect(screen.getByText('Dó central')).toBeInTheDocument();
    expect(screen.getByText('41% de erro')).toBeInTheDocument();

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((r) => within(r).queryByRole('rowheader')?.textContent).slice(1)).toEqual(['Caio', 'Lia']);
    expect(rows[1]).toHaveTextContent('ainda não jogou');
    expect(rows[1]).toHaveTextContent('0 dias');
    expect(within(rows[2]!).getByRole('img', { name: '2 de 7 dias' })).toBeInTheDocument();
    expect(rows[2]).toHaveTextContent('62%');
    expect(rows[2]).toHaveTextContent('Mi · 1ª linha');
    expect(rows[2]).toHaveTextContent('hoje');
  });

  it('with no answers yet, says so with the class code; few answers per note, says so too', async () => {
    withReport(week({ hasAnyAnswer: false, studiedCount: 0, averageMinutes: null, hardestNotes: [] }));
    renderAt(`/teacher/classrooms/${classroom.id}`);
    expect(await screen.findByText(/Ninguém jogou ainda/)).toHaveTextContent(
      'Ninguém jogou ainda. Passe o código K7MPQ3 para a turma.',
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('says when there are too few answers to know where the class gets stuck', async () => {
    withReport(week({ hardestNotes: [] }));
    renderAt(`/teacher/classrooms/${classroom.id}`);
    expect(await screen.findByText('Ainda há poucas respostas para saber.')).toBeInTheDocument();
  });
});
