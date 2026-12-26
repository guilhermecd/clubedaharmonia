import { ptBR } from '@clube/i18n';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

const id = '11111111-1111-4111-8111-111111111111';
const classroom = { id, schoolId: 'sc1', name: 'Teoria 1', inviteCode: 'K7MPQ3', maxAccidentals: 7 };
const lia = '22222222-2222-4222-8222-222222222222';
const teo = '33333333-3333-4333-8333-333333333333';
const cells = (current: number, code: string) =>
  ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'].map((stage, i) => ({
    stage,
    state: i < current ? 'done' : i === current ? 'current' : i < 3 ? 'locked' : 'comingSoon',
    substage: i === current ? code : null,
    openedByTeacher: false,
  }));
const assignment = {
  id: 'a1',
  stage: 'T2',
  substages: ['T2.3', 'T2.4'],
  dueDate: '2026-12-18',
  overdue: false,
  allStudents: true,
  estimate: { parts: 2, rounds: 6, minMinutes: 10, maxMinutes: 10 },
  doneCount: 1,
  inProgressCount: 0,
  notStartedCount: 1,
  students: [
    { studentId: lia, nickname: 'Lia', status: 'done', doneParts: 2 },
    { studentId: teo, nickname: 'Teo', status: 'notStarted', doneParts: 0 },
  ],
};

describe('teacher: task, class trail, student report', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: teacherUser as never }));

  it('the panel shows the task of the week and today’s challenge', async () => {
    fakeApiRoutes({
      [`GET /classrooms/${id}`]: [200, classroom],
      [`GET /classrooms/${id}/students`]: [200, []],
      [`GET /classrooms/${id}/assignments/current`]: [200, { assignment }],
      [`GET /classrooms/${id}/today`]: [
        200,
        { date: '2026-12-14', challengeSubstage: 'T1.3', challengePlayed: 4, enrolledCount: 15 },
      ],
    });
    renderAt(`/teacher/classrooms/${id}`);
    expect(await screen.findByText(ptBR.teaching.taskCard.title)).toBeInTheDocument();
    expect(screen.getByText(/T2 · Notas no teclado/)).toBeInTheDocument();
    expect(screen.getByText('4 jogaram')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: ptBR.teaching.giveTask })).toHaveAttribute(
      'href',
      `/teacher/classrooms/${id}/assignments/new`,
    );
  });

  it('cancels the task only after the confirmation', async () => {
    const fetchMock = fakeApiRoutes({
      [`GET /classrooms/${id}`]: [200, classroom],
      [`GET /classrooms/${id}/students`]: [200, []],
      [`GET /classrooms/${id}/assignments/current`]: [200, { assignment }],
      [`DELETE /classrooms/${id}/assignments/a1`]: [200, {}],
    });
    const deletes = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE');
    renderAt(`/teacher/classrooms/${id}`);
    const card = ptBR.teaching.taskCard;
    await userEvent.click(await screen.findByRole('button', { name: card.cancel }));
    expect(screen.getByText('Cancelar a tarefa da T2?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: card.cancelKeep }));
    expect(deletes()).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: card.cancel }));
    await userEvent.click(screen.getByRole('button', { name: card.cancelConfirm }));
    expect(deletes()).toHaveLength(1);
  });

  it('gives a task: the parts the class finished come unchecked; the estimate follows the choice', async () => {
    const fetchMock = fakeApiRoutes({
      [`GET /classrooms/${id}`]: [200, classroom],
      [`GET /classrooms/${id}/assignments/draft`]: [
        200,
        {
          stage: 'T2',
          parts: [
            { substage: 'T2.1', ready: true, doneByAll: true, rounds: 4 },
            { substage: 'T2.2', ready: true, doneByAll: false, rounds: 4 },
            { substage: 'T2.3', ready: true, doneByAll: false, rounds: 4 },
          ],
          students: [
            { studentId: lia, nickname: 'Lia', reachedStage: true },
            { studentId: teo, nickname: 'Teo', reachedStage: false },
          ],
        },
      ],
      [`POST /classrooms/${id}/assignments`]: [201, { ...assignment, opened: 1 }],
      [`GET /classrooms/${id}/students`]: [200, []],
    });
    const router = renderAt(`/teacher/classrooms/${id}/assignments/new`);
    const first = await screen.findByRole('checkbox', { name: /T2\.1/ });
    expect(first).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /T2\.2/ })).toBeChecked();
    expect(screen.getByText(/2 partes · cerca de/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: /T2\.3/ }));
    expect(screen.getByText(/1 parte · cerca de/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Abrir a T2 para quem ainda não chegou nela' })).toBeChecked();

    // chosen students
    await userEvent.click(screen.getByRole('radio', { name: ptBR.teaching.task.chooseStudents }));
    await userEvent.click(screen.getByRole('button', { name: ptBR.teaching.task.submit }));
    expect(screen.getByText(ptBR.teaching.task.noStudents)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Teo' }));
    await userEvent.click(screen.getByRole('button', { name: ptBR.teaching.task.submit }));

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({
      stage: 'T2',
      substages: ['T2.2'],
      openStage: true,
      studentIds: [teo],
    });
    await screen.findByTestId('invite-code');
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${id}`);
  });

  it('the class trail, "Ver alunos": a row per student, and "Abrir próxima" opens the next part for that one', async () => {
    const fetchMock = fakeApiRoutes({
      [`GET /classrooms/${id}`]: [200, classroom],
      [`GET /classrooms/${id}/trail`]: [
        200,
        {
          stages: [],
          students: [
            { studentId: lia, nickname: 'Lia', stages: cells(1, 'T2.3'), nextSubstage: 'T2.4' },
            { studentId: teo, nickname: 'Teo', stages: cells(0, 'T1.1'), nextSubstage: 'T1.2' },
          ],
        },
      ],
      [`POST /classrooms/${id}/trail/unlock`]: [200, { opened: 1 }],
    });
    renderAt(`/teacher/classrooms/${id}/trail`);
    const open = await screen.findByRole('button', { name: ptBR.teaching.trail.showStudents });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Lia' })).not.toBeInTheDocument();
    await userEvent.click(open);
    const table = within(screen.getByRole('region', { name: ptBR.teaching.trail.title })).getByRole('table');
    expect(within(table).getByRole('img', { name: 'T2: na parte T2.3' })).toHaveTextContent('2.3');
    expect(within(table).getAllByRole('img', { name: 'T1: concluída' })).toHaveLength(1);
    expect(within(table).getByRole('link', { name: 'Lia' })).toHaveAttribute(
      'href',
      `/teacher/classrooms/${id}/students/${lia}`,
    );
    await userEvent.click(within(table).getByRole('button', { name: 'Abrir a T1.2 para Teo' }));
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ substage: 'T1.2', studentIds: [teo] });
    expect(await screen.findByText(/T1\.2.*Teo/)).toBeInTheDocument();
  });

  it('Tarefas: every task, newest first, with who finished and what is late', async () => {
    const task = (n: number, stage: string, extra: object) => ({
      id: `a${n}`,
      stage,
      substages: [`${stage}.1`, `${stage}.2`],
      dueDate: '2026-12-18',
      overdue: false,
      allStudents: true,
      studentCount: 6,
      doneCount: 0,
      createdAt: `2026-12-0${n}T13:00:00.000Z`,
      ...extra,
    });
    fakeApiRoutes({
      [`GET /classrooms/${id}/assignments`]: [
        200,
        [
          task(3, 'T2', { doneCount: 3 }),
          task(2, 'T1', { overdue: true, dueDate: '2026-12-10', allStudents: false, studentCount: 1 }),
          task(1, 'T3', { overdue: true, doneCount: 6 }),
        ],
      ],
    });
    renderAt(`/teacher/classrooms/${id}/assignments`);
    const table = within(await screen.findByRole('table', { name: ptBR.teaching.tasks.title }));
    const [, t2, t1, t3] = table.getAllByRole('row');
    for (const text of ['T2 · ', 'A turma toda', '3 de 6', 'No prazo', '18/12/2026', '03/12/2026'])
      expect(t2).toHaveTextContent(text);
    for (const text of ['T1 · ', '1 aluno', '0 de 1', 'Venceu', '10/12/2026']) expect(t1).toHaveTextContent(text);
    expect(t3).toHaveTextContent('Todos concluíram');
    expect(t3).not.toHaveTextContent('Venceu');
    expect(screen.getByRole('link', { name: ptBR.teaching.giveTask })).toHaveAttribute(
      'href',
      `/teacher/classrooms/${id}/assignments/new`,
    );
    // a part of the task finds it too
    await userEvent.type(screen.getByRole('searchbox', { name: ptBR.teaching.tasks.search }), 't3.2');
    expect(table.getAllByRole('rowheader')).toHaveLength(1);
  });

  it('a student report: the four numbers, the last rounds and what they miss most', async () => {
    fakeApiRoutes({
      [`GET /classrooms/${id}/students/${lia}/report`]: [
        200,
        {
          studentId: lia,
          nickname: 'Lia',
          classroomName: 'Teoria 1',
          place: { substage: 'T2.3', level: 2 },
          task: { stage: 'T2', doneParts: 2, totalParts: 6, dueDate: '2026-12-18' },
          daysThisWeek: 5,
          minutesThisWeek: 22,
          reviewCount: 6,
          mostMissed: [],
          rounds: [
            {
              at: '2026-12-14T13:00:00.000Z',
              mode: 'trail',
              substage: 'T2.3',
              level: 2,
              stage: 'T2',
              correct: 9,
              total: 10,
              result: 'passed',
            },
            {
              at: '2026-12-13T13:00:00.000Z',
              mode: 'daily_challenge',
              substage: 'T1.3',
              level: 1,
              stage: 'T1',
              correct: 6,
              total: 10,
              result: 'practice',
            },
            // a Treino livre of one part says the part; of a whole stage, the stage
            {
              at: '2026-12-12T13:00:00.000Z',
              mode: 'free_practice',
              substage: 'T1.6',
              level: null,
              stage: 'T1',
              correct: 10,
              total: 10,
              result: 'practice',
            },
            {
              at: '2026-12-11T13:00:00.000Z',
              mode: 'free_practice',
              substage: null,
              level: null,
              stage: 'T1',
              correct: 8,
              total: 10,
              result: 'practice',
            },
          ],
          nextSubstage: 'T2.4',
        },
      ],
    });
    renderAt(`/teacher/classrooms/${id}/students/${lia}`);
    expect(await screen.findByRole('heading', { name: 'Lia', level: 1 })).toBeInTheDocument();
    expect(screen.getAllByText('T2.3 · nível 2')).toHaveLength(2); // the card and the last round
    expect(screen.getByText('2 de 6 partes')).toBeInTheDocument();
    expect(screen.getByText('5 dias · 22 min')).toBeInTheDocument();
    expect(screen.getByText('6 erros')).toBeInTheDocument();
    expect(screen.getByText(ptBR.teaching.student.passed)).toBeInTheDocument();
    expect(screen.getAllByText(ptBR.teaching.student.practice)).toHaveLength(3);
    expect(screen.getByText('Treino livre · T1.6')).toBeInTheDocument();
    expect(screen.getByText('Treino livre · T1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Abrir a T2\.4/ })).toBeInTheDocument();
    expect(screen.getByText('14/12/2026 10:00')).toBeInTheDocument(); // São Paulo
    await userEvent.type(screen.getByRole('searchbox', { name: ptBR.teaching.student.searchRounds }), 'desafio');
    expect(screen.getAllByRole('rowheader').map((h) => h.textContent)).toEqual(['Desafio do dia']);
  });
});
