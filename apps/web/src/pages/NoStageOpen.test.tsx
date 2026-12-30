import { STAGE_IDS } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { session } from '../auth/session';
import { AVAILABILITY, fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

/** An environment with no stage open (`AUTHORIZED_STAGES` empty): every screen says so, none breaks. */

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const id = 'c1';
const classroom = { id, name: '5º ano', school: { id: 'e1', name: 'Escola' }, inviteCode: 'ABC234' };
const trail = {
  stages: STAGE_IDS.map((stage) => ({
    stage,
    block: 'A',
    state: 'comingSoon',
    substageCount: 0,
    doneCount: 0,
    currentNumber: null,
    openedByTeacher: false,
  })),
  current: null,
  // a task given before its stage closed: nothing to be played
  assignment: { stage: 'T1', substages: ['T1.1'], dueDate: '2099-01-01', teacherName: 'Ana', doneCount: 0 },
};
const challenge = {
  date: '2026-12-30',
  substage: null,
  game: null,
  questionCount: 10,
  classmatesPlayed: 0,
  played: null,
};
const NONE = { [AVAILABILITY]: [200, { stages: [] }] as [number, unknown] };

describe('no stage open: the student', () => {
  const at = (path: string) => {
    session.set({ accessToken: 'token', user: student as never });
    fakeApiRoutes({
      ...NONE,
      'GET /trail': [200, trail],
      'GET /trail/stages/T1': [200, { stage: 'T1', stageNumber: 1, state: 'comingSoon', substages: [] }],
      'GET /daily-challenge': [200, challenge],
      'GET /practice': [200, { stages: STAGE_IDS.map((stage) => ({ stage, open: false, games: [], parts: [] })) }],
    });
    renderAt(path);
  };

  it('the start screen says the stages have not opened, never "all done", and shows no task', async () => {
    at('/student');
    const card = await screen.findByRole('region', { name: 'Trilha' });
    expect(card).toHaveTextContent(ptBR.trail.noneOpen);
    expect(card).not.toHaveTextContent(ptBR.trail.allDone);
    expect(within(card).queryByText(ptBR.teaching.pill)).toBeNull();
    expect(within(card).queryByRole('link', { name: ptBR.trail.continue })).toBeNull();
  });

  it.each([
    ['/student/trail', ptBR.trail.noneOpen],
    ['/student/trail/T1', ptBR.trail.stageComingSoon],
    ['/student/practice', ptBR.modes.practice.none],
    ['/student/challenge', ptBR.modes.challenge.none],
  ])('%s says there is nothing yet', async (path, text) => {
    at(path);
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('no stage open: the teacher', () => {
  const at = (path: string) => {
    session.set({ accessToken: 'token', user: teacherUser as never });
    fakeApiRoutes({
      ...NONE,
      [`GET /classrooms/${id}`]: [200, classroom],
      [`GET /classrooms/${id}/assignments/draft`]: [200, { stage: 'T2', parts: [], students: [] }],
      [`GET /classrooms/${id}/trail`]: [
        200,
        {
          stages: STAGE_IDS.map((stage) => ({
            stage,
            doneCount: 0,
            inProgressCount: 0,
            notStartedCount: 1,
            parts: [],
          })),
          students: [],
        },
      ],
    });
    renderAt(path);
  };

  it.each(['/teacher/trails', `/teacher/classrooms/${id}/trail`, `/teacher/classrooms/${id}/assignments/new`])(
    '%s says no stage is open',
    async (path) => {
      at(path);
      expect(await screen.findByText(ptBR.trails.noneOpen)).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByText(ptBR.trails.inUse)).toBeNull();
      expect(screen.queryByRole('button', { name: ptBR.teaching.task.submit })).toBeNull();
    },
  );
});

describe('some stages open, without T2: a new task', () => {
  it('starts on the first stage open', async () => {
    session.set({ accessToken: 'token', user: teacherUser as never });
    fakeApiRoutes({
      [AVAILABILITY]: [200, { stages: ['T1'] }],
      [`GET /classrooms/${id}`]: [200, classroom],
      [`GET /classrooms/${id}/assignments/draft`]: [
        200,
        { stage: 'T1', parts: [{ substage: 'T1.1', ready: true, doneByAll: false, rounds: 4 }], students: [] },
      ],
    });
    renderAt(`/teacher/classrooms/${id}/assignments/new`);
    expect(await screen.findByRole('combobox', { name: ptBR.teaching.task.stage })).toHaveValue('T1');
  });
});
