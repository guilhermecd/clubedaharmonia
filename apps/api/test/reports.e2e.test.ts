import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  openPart,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

describe('weekly report', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const report = (token: string, classroomId: string) =>
    api(app).get(`/classrooms/${classroomId}/weekly-report`).auth(token, { type: 'bearer' });

  /** A student plays a round of T3.5 through the API; stops after `count`. */
  async function play(token: string, right: number, count = 10) {
    const { body: round } = await api(app)
      .post('/trail/rounds')
      .auth(token, { type: 'bearer' })
      .send({ substage: 'T3.5' })
      .expect(200);
    await answerRound(app, token, round.sessionId, right, count);
  }

  it("shows the class's week: who studied, rounds, accuracy", async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'r1');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    await joinAsStudent(app, inviteCode, 'Caio');
    await openPart(app, token, classroomId, 'T3.5');
    await play(lia.token, 8); // a full round, 8 right
    await play(teo.token, 2, 4); // left after 4 answers, 2 right

    const { body } = await report(token, classroomId).expect(200);
    expect(body).toMatchObject({ enrolledCount: 3, studiedCount: 2, hasAnyAnswer: true });
    expect(body.averageMinutes).toEqual(expect.any(Number));
    expect(body.students.map((s: { nickname: string }) => s.nickname)).toEqual(['Caio', 'Teo', 'Lia']);
    expect(body.students[1]).toMatchObject({ completedRounds: 0, correctPercent: 50, lastPlayedDaysAgo: 0 });
    expect(body.students[2]).toMatchObject({ completedRounds: 1, correctPercent: 80 });
    expect(body.students[2].daysPlayed.filter(Boolean)).toHaveLength(1);
    expect(body.students[0]).toMatchObject({ correctPercent: null, lastPlayedOn: null, weakestNote: null });

    // the list of students has the same last activity, and none for who has not played
    const { body: students } = await api(app)
      .get(`/classrooms/${classroomId}/students`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    const activity = Object.fromEntries(
      students.map((s: { nickname: string; lastActivityAt: string | null }) => [s.nickname, s.lastActivityAt]),
    );
    expect(activity.Caio).toBeNull();
    expect(Math.abs(Date.now() - Date.parse(activity.Lia))).toBeLessThan(60_000);
  });

  it('shows only nicknames: no other personal data of the students', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'r2');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T3.5');
    await play(lia.token, 5);
    const { body } = await report(token, classroomId).expect(200);
    expect(Object.keys(body.students[0]).sort()).toEqual(
      [
        'completedRounds',
        'correctPercent',
        'daysPlayed',
        'lastPlayedDaysAgo',
        'lastPlayedOn',
        'nickname',
        'studentId',
        'weakestNote',
      ].sort(),
    );
    expect(JSON.stringify(body)).not.toMatch(/pin|email|password/i);
  });

  it('a class where nobody played yet', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'r3');
    await joinAsStudent(app, inviteCode, 'Lia');
    const { body } = await report(token, classroomId).expect(200);
    expect(body).toMatchObject({ hasAnyAnswer: false, studiedCount: 0, averageMinutes: null, hardestNotes: [] });
  });

  it("only the class's teacher sees it: not another teacher, not a student, not without login", async () => {
    const mine = await teacherWithClassroom(app, 'r4');
    const other = await teacherWithClassroom(app, 'r5');
    const lia = await joinAsStudent(app, mine.inviteCode, 'Lia');
    await report(other.token, mine.classroomId).expect(404);
    await report(lia.token, mine.classroomId).expect(403);
    await api(app).get(`/classrooms/${mine.classroomId}/weekly-report`).expect(401);
  });

  it("a student's rounds count only in the class they logged in with", async () => {
    const a = await teacherWithClassroom(app, 'r6');
    const b = await teacherWithClassroom(app, 'r7');
    const lia = await joinAsStudent(app, a.inviteCode, 'Lia');
    await openPart(app, a.token, a.classroomId, 'T3.5');
    await play(lia.token, 10);
    const { body } = await report(b.token, b.classroomId).expect(200);
    expect(body).toMatchObject({ enrolledCount: 0, studiedCount: 0, hasAnyAnswer: false });
  });
});
