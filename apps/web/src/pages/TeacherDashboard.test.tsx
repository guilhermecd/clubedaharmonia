import { ptBR } from '@clube/i18n';
import { screen } from '@testing-library/react';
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
    expect(screen.queryByRole('button', { name: ptBR.teacherHome.newClassroom })).not.toBeInTheDocument();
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
    expect(screen.getByRole('button', { name: ptBR.teacherHome.newClassroom })).toBeInTheDocument();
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

  it('gives a student a new PIN only after confirming', async () => {
    const fetchMock = fakeApiRoutes({
      [`GET /classrooms/${classroom.id}`]: [200, classroom],
      [`GET /classrooms/${classroom.id}/students`]: [
        200,
        [{ studentId: 's1', nickname: 'Lia', joinedAt: '2026-12-11T10:00:00.000Z' }],
      ],
      [`POST /classrooms/${classroom.id}/students/s1/reset-pin`]: [201, { pin: '5823' }],
    });
    renderAt(`/teacher/classrooms/${classroom.id}`);
    await userEvent.click(await screen.findByRole('button', { name: ptBR.classroom.resetPin }));
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringMatching(/\/reset-pin$/), expect.anything());

    await userEvent.click(screen.getByRole('button', { name: ptBR.classroom.confirm }));
    expect(await screen.findByRole('status')).toHaveTextContent('Novo PIN de Lia: 5823');
  });

  it('says so when the classroom does not exist or belongs to someone else', async () => {
    fakeApiRoutes({});
    renderAt(`/teacher/classrooms/${classroom.id}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(ptBR.classroom.notFound);
  });
});
