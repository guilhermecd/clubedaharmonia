import 'reflect-metadata';
import {
  type TrailQuestion,
  STAGES,
  drawDailyChallenge,
  planDailyChallenge,
  challengeSeed,
  drawTrailRound,
  drawTrebleReadingRound,
  hasOptions,
  newSeed,
  reviewTarget,
  saoPauloDate,
  seededRandom,
} from '@clube/games';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { dueAtOf } from '../common/assignments.js';
import { generateInviteCode, nicknameKey } from '../common/codes.js';
import { hashSecret } from '../common/secrets.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { addDays, startOfLocalDay, weekOf } from '../reports/week.js';

/**
 * DEVELOPMENT ONLY. Creates, for the demo teacher (demo@clube.local), a class with 6 made-up
 * students, rounds spread over this week (for the weekly report) and students at different places
 * of the trail (for the trail screens), errors in Lia's Revisão, 4 days in a row for Lia,
 * today's Desafio do dia played by 3 classmates, T2 opened by hand for Gui, Lia's last trail
 * rounds and a task (T2.3 to T2.8, due in 4 days) for the teacher's screens. Run again to redo it.
 * Nicknames are invented; nothing here is real student data.
 */
const DEMO_EMAIL = 'demo@clube.local';
/** Name the students see: "Prof. Ana pediu até sexta". */
const DEMO_NAME = 'Ana';
const CLASS_NAME = 'Relatório de demonstração';
const PIN = '1234';

const url = process.env.DATABASE_URL ?? '';
if (process.env.NODE_ENV === 'production' || !/localhost|127\.0\.0\.1/.test(url)) {
  throw new Error('seed-demo-report only runs on a local development database');
}

/** A round on a day of the week (0 = Monday), at a São Paulo hour; `stopAfter` leaves it unfinished. */
interface Plan {
  day: number;
  hour: number;
  accuracy: number;
  stopAfter?: number;
}
const STUDENTS: [string, Plan[]][] = [
  ['Lia', [0, 2, 4, 6].map((day) => ({ day, hour: 15, accuracy: 0.8 }))],
  ['Teo', [0, 1, 2, 3, 4, 5].map((day) => ({ day, hour: 18, accuracy: 0.95 }))],
  [
    'Duda',
    [
      { day: 1, hour: 10, accuracy: 0.6 },
      { day: 3, hour: 10, accuracy: 0.6, stopAfter: 4 },
    ],
  ],
  [
    'Gui',
    [
      { day: 5, hour: 9, accuracy: 0.5 },
      { day: 6, hour: 9, accuracy: 0.5, stopAfter: 3 },
    ],
  ],
  ['Nina', [{ day: -5, hour: 14, accuracy: 0.8 }]], // played last week only
  ['Caio', []], // never played
];

/** Open parts of the trail per student: [part, level, good rounds, done, opened by the teacher]. */
type Part = [substage: string, level: number, goodRounds: number, done: boolean, byTeacher?: boolean];
const T1_DONE: Part[] = ['T1.1', 'T1.2', 'T1.3', 'T1.4', 'T1.5', 'T1.6', 'T1.7'].map((id) => [id, 1, 2, true]);
const TRAIL_PLACES: Record<string, Part[]> = {
  // T1 done, T2 at part 3, level 2
  Lia: [...T1_DONE, ['T2.1', 1, 2, true], ['T2.2', 1, 2, true], ['T2.3', 2, 0, false]],
  // in the middle of T1
  Teo: [
    ['T1.1', 1, 2, true],
    ['T1.2', 6, 2, true],
    ['T1.3', 2, 0, false],
  ],
  // the teacher opened T3 by hand: two parts done, on the last level of the third
  Duda: [
    ['T1.1', 1, 0, false],
    ['T3.1', 2, 2, true, true],
    ['T3.2', 2, 2, true],
    ['T3.3', 1, 1, false],
  ],
  // the teacher opened T2 by hand (Gui already knows the sounds of T1)
  Gui: [
    ['T1.1', 1, 0, false],
    ['T2.1', 1, 0, false, true],
  ],
};

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const prisma = app.get(PrismaService);
const random = seededRandom(2026);
try {
  const teacher = await prisma.user.findFirstOrThrow({ where: { email: DEMO_EMAIL, kind: 'teacher' } });
  await prisma.user.update({ where: { id: teacher.id }, data: { name: DEMO_NAME } });
  const school = await prisma.school.findFirstOrThrow({ where: { members: { some: { usersId: teacher.id } } } });

  // start over: the class, its students and their rounds
  const old = await prisma.classroom.findMany({
    where: { teacherId: teacher.id, name: CLASS_NAME },
    include: { enrollments: true },
  });
  const oldStudents = old.flatMap((c) => c.enrollments.map((e) => e.studentId));
  await prisma.user.deleteMany({ where: { id: { in: oldStudents } } });
  await prisma.classroom.deleteMany({ where: { id: { in: old.map((c) => c.id) } } });

  const classroom = await prisma.classroom.create({
    data: { schoolsId: school.id, teacherId: teacher.id, name: CLASS_NAME, inviteCode: generateInviteCode() },
  });
  const pinHash = await hashSecret(PIN);
  const now = new Date();
  const week = weekOf(now);

  const ids = new Map<string, string>();
  for (const [nickname, plans] of STUDENTS) {
    const student = await prisma.user.create({ data: { kind: 'student', nickname, pinHash } });
    ids.set(nickname, student.id);
    await prisma.enrollment.create({
      data: { classroomsId: classroom.id, studentId: student.id, nickname, nicknameKey: nicknameKey(nickname) },
    });
    for (const [substage, level, goodRounds, done, byTeacher] of TRAIL_PLACES[nickname] ?? []) {
      await prisma.stageProgress.create({
        data: {
          studentId: student.id,
          classroomsId: classroom.id,
          stage: substage.split('.')[0]!,
          substage,
          level,
          goodRounds,
          completedAt: done ? now : null,
          cardSeenAt: done ? now : null,
          ...(byTeacher ? { unlockedBy: 'teacher' as const, unlockedByUserId: teacher.id } : {}),
        },
      });
    }
    for (const plan of plans) {
      let startedAt = new Date(startOfLocalDay(addDays(week.days[0]!, plan.day)).getTime() + plan.hour * 3_600_000);
      if (startedAt > now) startedAt = new Date(now.getTime() - 2 * 3_600_000);
      const seed = newSeed();
      const questions = drawTrebleReadingRound(seed);
      const count = plan.stopAfter ?? questions.length;
      // outside the staff is harder: the class misses Dó4, Ré4 and Sol5 more
      const answers = questions.slice(0, count).map((q, i) => {
        const outside =
          (q.note.octave === 4 && 'CD'.includes(q.note.note.letter)) ||
          (q.note.octave === 5 && q.note.note.letter === 'G');
        const isCorrect = random() < plan.accuracy - (outside ? 0.35 : 0);
        return {
          position: i,
          question: {
            note: { letter: q.note.note.letter, accidental: q.note.note.accidental, octave: q.note.octave },
            options: q.options.map((o) => ({ letter: o.letter, accidental: o.accidental })),
            correctIndex: q.correctIndex,
          },
          answer: { optionIndex: isCorrect ? q.correctIndex : (q.correctIndex + 1) % 4 },
          isCorrect,
          timeMs: 4000 + Math.floor(random() * 5000),
          createdAt: new Date(startedAt.getTime() + (i + 1) * 9_000),
        };
      });
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const finished = count === questions.length;
      const lastAt = answers.at(-1)!.createdAt;
      await prisma.gameSession.create({
        data: {
          studentId: student.id,
          classroomsId: classroom.id,
          seed,
          game: 'lightning',
          stage: 'T3',
          mode: 'free_practice',
          startedAt,
          finishedAt: finished ? lastAt : null,
          durationSeconds: finished ? Math.round((lastAt.getTime() - startedAt.getTime()) / 1000) : null,
          correctCount,
          wrongCount: answers.length - correctCount,
          score: finished ? correctCount : 0,
          answers: {
            create: answers.map((a) => ({ ...a, result: a.isCorrect ? ('correct' as const) : ('wrong' as const) })),
          },
        },
      });
    }
  }

  // Lia: errors to review, from the trail and from a challenge
  const lia = ids.get('Lia')!;
  const wrongAnswer = (q: TrailQuestion) =>
    hasOptions(q)
      ? { optionIndex: (q.correctIndex + 1) % q.options.length }
      : { keys: [Math.min(...(q.kind === 'find' ? q.targets : [])) - 2] };
  const errors: [
    substage: string,
    level: number,
    seed: number,
    source: 'trail' | 'daily_challenge',
    misses: number,
    hits: number,
  ][] = [
    ['T2.3', 1, 11, 'trail', 2, 0],
    ['T2.3', 1, 12, 'trail', 1, 1],
    ['T2.5', 1, 13, 'trail', 1, 0],
    ['T2.2', 1, 14, 'trail', 1, 0],
    ['T1.2', 3, 15, 'daily_challenge', 4, 0],
    ['T1.6', 4, 17, 'trail', 2, 1],
    ['T3.5', 2, 16, 'trail', 1, 0],
    ['T3.1', 2, 18, 'trail', 1, 0],
  ];
  const seen = new Set<string>();
  for (const [substage, level, seed, source, misses, hits] of errors) {
    const question = drawTrailRound(substage, level, seed).find(
      (q) => !seen.has(`${substage}:${reviewTarget(q, level, wrongAnswer(q))}`),
    )!;
    const target = reviewTarget(question, level, wrongAnswer(question));
    seen.add(`${substage}:${target}`);
    await prisma.reviewItem.create({
      data: {
        studentId: lia,
        classroomsId: classroom.id,
        stage: substage.split('.')[0]!,
        substage,
        target,
        source,
        question: JSON.parse(JSON.stringify(question)) as object,
        lastAnswer: wrongAnswer(question),
        misses,
        hits,
      },
    });
  }
  // Lia: a round on up to 3 earlier days of this week (on a Monday, this morning): "3 dias nesta semana"
  const thisWeek = weekOf(now);
  const earlierDays = thisWeek.days.filter((day) => day < saoPauloDate(now)).slice(-3);
  for (const day of earlierDays.length > 0 ? earlierDays : [saoPauloDate(now)]) {
    // 4 p.m. in São Paulo that day (never in the future)
    const at = new Date(Math.min(startOfLocalDay(day).getTime() + 16 * 3_600_000, now.getTime() - 3_600_000));
    await prisma.gameSession.create({
      data: {
        studentId: lia,
        classroomsId: classroom.id,
        game: 'listen',
        stage: 'T1',
        mode: 'free_practice',
        startedAt: at,
        finishedAt: new Date(at.getTime() + 90_000),
        durationSeconds: 90,
        correctCount: 9,
        wrongCount: 1,
        score: 9,
      },
    });
  }
  // today's challenge, played by 3 classmates (Lia has not played it yet)
  const today = saoPauloDate(now);
  const seed = challengeSeed(classroom.id, today);
  // a class that has only begun: T1.1, as every student has it
  const plan = planDailyChallenge(STAGES, [], classroom.id, today)!;
  const { substage } = plan;
  const questions = drawDailyChallenge(plan, classroom.id, today);
  for (const [nickname, correct] of [
    ['Teo', 9],
    ['Duda', 7],
    ['Gui', 6],
  ] as const) {
    await prisma.gameSession.create({
      data: {
        studentId: ids.get(nickname)!,
        classroomsId: classroom.id,
        seed,
        game: 'listen',
        stage: 'T1',
        substage,
        mode: 'daily_challenge',
        dailyChallengeDate: new Date(`${today}T00:00:00Z`),
        questions: JSON.parse(JSON.stringify(questions)) as object,
        startedAt: new Date(now.getTime() - 3_600_000),
        finishedAt: new Date(now.getTime() - 3_500_000),
        durationSeconds: 100,
        correctCount: correct,
        wrongCount: 10 - correct,
        score: correct,
      },
    });
  }
  // Lia's last trail rounds on T2.3: one under 8 (repeat), one good (level 1 → 2)
  for (const [minutesAgo, level, correct] of [
    [50, 1, 6],
    [40, 1, 9],
  ] as const) {
    const startedAt = new Date(now.getTime() - minutesAgo * 60_000);
    await prisma.gameSession.create({
      data: {
        studentId: lia,
        classroomsId: classroom.id,
        seed: newSeed(),
        game: 'find',
        stage: 'T2',
        substage: 'T2.3',
        level,
        mode: 'trail',
        startedAt,
        finishedAt: new Date(startedAt.getTime() + 150_000),
        durationSeconds: 150,
        correctCount: correct,
        wrongCount: 10 - correct,
        score: correct,
      },
    });
  }

  // the task of the week: T2 from part 3 on, for the whole class, due in 4 days
  const taskParts = ['T2.3', 'T2.4', 'T2.5', 'T2.6', 'T2.7', 'T2.8'];
  await prisma.assignment.create({
    data: {
      classroomsId: classroom.id,
      createdBy: teacher.id,
      title: 'T2',
      game: 'trail',
      stage: 'T2',
      substages: taskParts,
      allStudents: true,
      opensStage: false,
      dueAt: dueAtOf(addDays(today, 4)),
      createdAt: startOfLocalDay(week.days[0]!),
    },
  });

  console.log(`Turma "${CLASS_NAME}" (código ${classroom.inviteCode}) com ${STUDENTS.length} alunos, PIN ${PIN}.`);
} finally {
  await app.close();
}
