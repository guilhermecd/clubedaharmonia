import { z } from 'zod';
import { type Week, daysBetween, localDate } from './week.js';

/** A note as stored in `answers.question.note`. */
export interface StoredNote {
  letter: string;
  accidental: number;
  octave: number;
  /** Without it, treble: every answer before the T4. */
  clef?: string;
}

const storedNote = z.object({
  note: z
    .object({
      letter: z.string(),
      accidental: z.number().int(),
      octave: z.number().int(),
      clef: z.string().exactOptional(),
    })
    .exactOptional(),
});

/**
 * The note an answer read on the staff, from `answers.question`: none when the question reads no
 * note; `false` when the record has a note in a shape this version does not know (left out of the
 * count, never guessed at).
 */
export function noteOfAnswer(question: unknown): StoredNote | undefined | false {
  const read = storedNote.safeParse(question);
  return read.success ? read.data.note : false;
}

/** One recorded round of the week, with its answers. */
export interface ReportSession {
  studentId: string;
  startedAt: Date;
  finishedAt: Date | null;
  durationSeconds: number | null;
  /** `note`: the note read on the staff; answers of other games have none and only count as right or wrong. */
  answers: { createdAt: Date; isCorrect: boolean; note?: StoredNote | undefined }[];
}

export interface ReportStudent {
  studentId: string;
  nickname: string;
  /** Last answer ever in this class, any week. */
  lastAnsweredAt: Date | null;
}

export interface HardNote {
  note: StoredNote;
  answers: number;
  wrong: number;
  errorPercent: number;
}

export interface StudentWeek {
  studentId: string;
  nickname: string;
  /** Monday to Sunday: true on the days with at least one answer. */
  daysPlayed: boolean[];
  completedRounds: number;
  /** Null without answers this week. */
  correctPercent: number | null;
  /** The note with the most wrong answers this week; null with none wrong. */
  weakestNote: StoredNote | null;
  lastPlayedOn: string | null;
  lastPlayedDaysAgo: number | null;
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  enrolledCount: number;
  studiedCount: number;
  /** Average minutes among the students who studied; null if nobody did. */
  averageMinutes: number | null;
  hasAnyAnswer: boolean;
  hardestNotes: HardNote[];
  students: StudentWeek[];
}

/** Below this many answers in the week, a note's error rate is not shown: it would mislead. */
export const MIN_ANSWERS_PER_NOTE = 5;
const HARDEST_COUNT = 3;

const noteKey = (n: StoredNote) => `${n.letter}${n.accidental}:${n.octave}:${n.clef ?? 'treble'}`;
const percent = (part: number, whole: number) => Math.round((100 * part) / whole);
/** Low to high on the staff, for stable ties. */
const staffOrder = (n: StoredNote) => n.octave * 7 + 'CDEFGAB'.indexOf(n.letter);

/** Seconds a round took: its duration if finished, else from its start to its last answer. */
export function sessionSeconds(s: ReportSession): number {
  if (s.finishedAt && s.durationSeconds !== null) return s.durationSeconds;
  const last = s.answers.reduce<Date | null>((max, a) => (!max || a.createdAt > max ? a.createdAt : max), null);
  return last ? Math.max(0, Math.round((last.getTime() - s.startedAt.getTime()) / 1000)) : 0;
}

/** Answers and wrong answers per note. */
function tallyNotes(answers: ReportSession['answers']) {
  const byNote = new Map<string, { note: StoredNote; answers: number; wrong: number }>();
  for (const a of answers) {
    if (!a.note) continue;
    const key = noteKey(a.note);
    const entry = byNote.get(key) ?? { note: a.note, answers: 0, wrong: 0 };
    entry.answers += 1;
    if (!a.isCorrect) entry.wrong += 1;
    byNote.set(key, entry);
  }
  return [...byNote.values()];
}

/**
 * The teacher's weekly report of a class, from its enrolled students and the rounds they
 * started this week. Only nicknames come out: no other personal data.
 */
export function buildWeeklyReport(
  week: Week,
  now: Date,
  students: ReportStudent[],
  sessions: ReportSession[],
): WeeklyReport {
  const today = localDate(now);
  const rows: StudentWeek[] = students.map((student) => {
    const mine = sessions.filter((s) => s.studentId === student.studentId);
    const answers = mine.flatMap((s) => s.answers);
    const days = new Set(answers.map((a) => localDate(a.createdAt)));
    const correct = answers.filter((a) => a.isCorrect).length;
    const weakest = tallyNotes(answers)
      .filter((n) => n.wrong > 0)
      .sort(
        (a, b) =>
          b.wrong - a.wrong || b.wrong / b.answers - a.wrong / a.answers || staffOrder(a.note) - staffOrder(b.note),
      )[0];
    const lastPlayedOn = student.lastAnsweredAt ? localDate(student.lastAnsweredAt) : null;
    return {
      studentId: student.studentId,
      nickname: student.nickname,
      daysPlayed: week.days.map((d) => days.has(d)),
      completedRounds: mine.filter((s) => s.finishedAt).length,
      correctPercent: answers.length ? percent(correct, answers.length) : null,
      weakestNote: weakest?.note ?? null,
      lastPlayedOn,
      lastPlayedDaysAgo: lastPlayedOn ? daysBetween(lastPlayedOn, today) : null,
    };
  });

  const studied = new Set(sessions.filter((s) => s.answers.length).map((s) => s.studentId));
  const enrolled = new Set(students.map((s) => s.studentId));
  const studiedIds = [...studied].filter((id) => enrolled.has(id));
  const totalSeconds = sessions.filter((s) => studied.has(s.studentId)).reduce((sum, s) => sum + sessionSeconds(s), 0);

  const hardestNotes = tallyNotes(sessions.flatMap((s) => s.answers))
    .filter((n) => n.answers >= MIN_ANSWERS_PER_NOTE && n.wrong > 0)
    .map((n) => ({ ...n, errorPercent: percent(n.wrong, n.answers) }))
    .sort((a, b) => b.errorPercent - a.errorPercent || b.wrong - a.wrong || staffOrder(a.note) - staffOrder(b.note))
    .slice(0, HARDEST_COUNT);

  // who needs attention first: nobody-played-this-week, then the lowest accuracy
  const byName = (a: StudentWeek, b: StudentWeek) => a.nickname.localeCompare(b.nickname, 'pt-BR');
  rows.sort((a, b) => {
    if (a.correctPercent === null || b.correctPercent === null) {
      if (a.correctPercent === b.correctPercent) return byName(a, b);
      return a.correctPercent === null ? -1 : 1;
    }
    return a.correctPercent - b.correctPercent || byName(a, b);
  });

  return {
    weekStart: week.days[0]!,
    weekEnd: week.days[6]!,
    enrolledCount: students.length,
    studiedCount: studiedIds.length,
    averageMinutes: studiedIds.length ? Math.round(totalSeconds / studiedIds.length / 60) : null,
    hasAnyAnswer: students.some((s) => s.lastAnsweredAt),
    hardestNotes,
    students: rows,
  };
}
