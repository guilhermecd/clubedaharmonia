import { describe, expect, it } from 'vitest';
import { weekOf } from './week.js';
import { type ReportSession, buildWeeklyReport, sessionSeconds } from './weekly-report.js';

// Wednesday 16 December 2026, 15:00 in São Paulo
const NOW = new Date('2026-12-16T18:00:00Z');
const WEEK = weekOf(NOW);
const C4 = { letter: 'C', accidental: 0, octave: 4 };
const E4 = { letter: 'E', accidental: 0, octave: 4 };
const G5 = { letter: 'G', accidental: 0, octave: 5 };

/** A round started at a São Paulo time ("2026-12-14T10:00"), with answers a minute apart. */
function round(
  studentId: string,
  localStart: string,
  answers: [typeof C4, boolean][],
  finished = answers.length === 10,
): ReportSession {
  const startedAt = new Date(`${localStart}:00-03:00`);
  const list = answers.map(([note, isCorrect], i) => ({
    note,
    isCorrect,
    createdAt: new Date(startedAt.getTime() + (i + 1) * 60_000),
  }));
  return {
    studentId,
    startedAt,
    finishedAt: finished ? list.at(-1)!.createdAt : null,
    durationSeconds: finished ? answers.length * 60 : null,
    answers: list,
  };
}
const times = <T>(n: number, item: T): T[] => Array.from({ length: n }, () => item);

describe('buildWeeklyReport', () => {
  const students = [
    { studentId: 'lia', nickname: 'Lia', lastAnsweredAt: new Date('2026-12-16T13:00:00Z') },
    { studentId: 'teo', nickname: 'Teo', lastAnsweredAt: new Date('2026-12-15T13:00:00Z') },
    { studentId: 'caio', nickname: 'Caio', lastAnsweredAt: null },
    { studentId: 'nina', nickname: 'Nina', lastAnsweredAt: new Date('2026-12-02T13:00:00Z') },
  ];
  const sessions = [
    // Lia: Monday a full round, 6 right; Wednesday 3 answers then left
    round('lia', '2026-12-14T10:00', [
      ...times(4, [C4, false] as [typeof C4, boolean]),
      ...times(6, [E4, true] as [typeof C4, boolean]),
    ]),
    round('lia', '2026-12-16T09:00', [
      [C4, false],
      [G5, true],
      [G5, true],
    ]),
    // Teo: Tuesday a full round, 9 right
    round('teo', '2026-12-15T10:00', [[C4, false], ...times(9, [E4, true] as [typeof C4, boolean])]),
  ];
  const report = buildWeeklyReport(WEEK, NOW, students, sessions);

  it('counts who studied, out of the enrolled students, and the average time of those who did', () => {
    expect(report.enrolledCount).toBe(4);
    expect(report.studiedCount).toBe(2);
    // Lia 10 min + 3 min (abandoned: start to last answer), Teo 10 min → 23 / 2 = 11.5 → 12
    expect(report.averageMinutes).toBe(12);
    expect(report.weekStart).toBe('2026-12-14');
    expect(report.weekEnd).toBe('2026-12-20');
  });

  it('names the notes the class misses most, only with at least 5 answers', () => {
    // C4: 6 answers, 6 wrong; E4: 15 answers, 0 wrong; G5: 2 answers (too few)
    expect(report.hardestNotes).toEqual([{ note: C4, answers: 6, wrong: 6, errorPercent: 100 }]);
  });

  it('the Dó central of each clef is a note of its own; without a clef it is the treble one', () => {
    const bass = { ...C4, clef: 'bass' };
    const mixed = [round('lia', '2026-12-15T10:00', [...times(6, [C4, false]), ...times(5, [bass, false])] as never)];
    expect(buildWeeklyReport(WEEK, NOW, students, mixed).hardestNotes.map((n) => n.note)).toEqual([C4, bass]);
  });

  it('puts first who did not play, then the lowest accuracy', () => {
    expect(report.students.map((s) => s.nickname)).toEqual(['Caio', 'Nina', 'Lia', 'Teo']);
  });

  it('fills each student row', () => {
    const lia = report.students.find((s) => s.nickname === 'Lia')!;
    expect(lia).toMatchObject({
      daysPlayed: [true, false, true, false, false, false, false],
      completedRounds: 1, // the abandoned round does not count
      correctPercent: 62, // 8 of 13
      weakestNote: C4,
      lastPlayedOn: '2026-12-16',
      lastPlayedDaysAgo: 0,
    });
    const teo = report.students.find((s) => s.nickname === 'Teo')!;
    expect(teo).toMatchObject({ correctPercent: 90, lastPlayedDaysAgo: 1 });
    const caio = report.students.find((s) => s.nickname === 'Caio')!;
    expect(caio).toMatchObject({
      daysPlayed: times(7, false),
      completedRounds: 0,
      correctPercent: null,
      weakestNote: null,
      lastPlayedOn: null,
    });
    // played two weeks ago: no answers this week, but "Última vez" shows the date
    expect(report.students.find((s) => s.nickname === 'Nina')).toMatchObject({
      correctPercent: null,
      lastPlayedOn: '2026-12-02',
      lastPlayedDaysAgo: 14,
    });
  });

  it('a class where nobody ever played says so', () => {
    const empty = buildWeeklyReport(WEEK, NOW, [{ studentId: 'a', nickname: 'Ana', lastAnsweredAt: null }], []);
    expect(empty).toMatchObject({ hasAnyAnswer: false, studiedCount: 0, averageMinutes: null, hardestNotes: [] });
  });

  it('a round left with no answers takes no time', () => {
    expect(sessionSeconds(round('x', '2026-12-14T10:00', [], false))).toBe(0);
  });
});
