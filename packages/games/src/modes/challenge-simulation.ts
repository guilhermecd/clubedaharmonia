import { publicQuestion } from '../contracts/public-question';
import { hasOptions } from '../keyboard/questions';
import type { PlannedQuestion } from '../keyboard/rounds';
import { STAGES, trailFor } from '../trail/stages';
import type { Stage, StageId } from '../trail/types';
import { levelsOf } from '../v2';
import { type StudentReach, drawDailyChallenge, planDailyChallenge } from './daily-challenge';
import { questionTarget } from './modes';
import { TRAIL_T1_T4 } from '../testing/partial-trail';

/*
 * Simulation of the Desafio do dia over many days (Fase 7.1, bloco B): classes at different points
 * of the trail, and how varied the days come out. Only the tests use it.
 */

/** A class: each student's open parts, by the parts finished and the one being played. */
export function classAt(
  trail: readonly Stage[],
  students: readonly { done: readonly string[]; playing?: readonly [string, number] }[],
): StudentReach[] {
  return students.map(({ done, playing }) => {
    const reach = new Map(done.map((id) => [id, { level: levelsOf(id), done: true }]));
    if (playing) reach.set(playing[0], { level: playing[1], done: false });
    if (reach.size === 0) reach.set(trail[0]!.substages[0]!.id, { level: 1, done: false });
    return reach;
  });
}

/** Every part of these stages (review parts included). */
export const partsOf = (trail: readonly Stage[], ...stages: string[]) =>
  trail.filter((s) => stages.includes(s.id)).flatMap((s) => s.substages.map((p) => p.id));

/** "2027-01-01" plus `n` days. */
export const dayAfter = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** A day of challenge as the simulation sees it. */
export interface ChallengeDay {
  substage: string;
  levels: readonly number[];
  questions: readonly PlannedQuestion[];
}

const ORDERLESS = new Set(['options', 'cards', 'partners', 'bank', 'arrows', 'names']);

/**
 * A question as the student sees it, the same whatever the order of its options or cards: two
 * questions that differ only by a shuffle are the same question.
 */
export function fingerprint(q: PlannedQuestion): string {
  const normalize = (value: unknown, key = ''): unknown => {
    if (Array.isArray(value)) {
      const items = value.map((v) => normalize(v));
      return ORDERLESS.has(key) ? items.map((i) => JSON.stringify(i)).sort() : items;
    }
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([k]) => k !== 'index')
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => [k, normalize(v, k)]),
      );
    }
    return value;
  };
  return JSON.stringify(normalize(publicQuestion(q.question)));
}

/** What the question asks about, whatever its wording: its family and subject. */
const meaning = (q: PlannedQuestion) => `${q.evidence?.family ?? q.question.kind}|${questionTarget(q.question)}`;

const share = (part: number, all: number) => Math.round((1000 * part) / Math.max(all, 1)) / 10;
const count = <T>(items: readonly T[]) => {
  const map = new Map<T, number>();
  for (const i of items) map.set(i, (map.get(i) ?? 0) + 1);
  return map;
};

/** The figures of a run of days. */
export function varietyOf(days: readonly ChallengeDay[], reach: readonly StudentReach[]) {
  const questions = days.flatMap((d) => d.questions);
  const parts = days.map((d) => d.substage);
  let sameAsYesterday = 0;
  let longestRun = 1;
  let run = 1;
  for (let i = 1; i < parts.length; i++) {
    if (parts[i] === parts[i - 1]) {
      sameAsYesterday++;
      longestRun = Math.max(longestRun, ++run);
    } else run = 1;
  }
  // a question (or a subject) asked again within the 7 days before
  const repeatedWithin = (key: (q: PlannedQuestion) => string) => {
    let repeated = 0;
    days.forEach((day, i) => {
      const before = new Set(days.slice(Math.max(0, i - 7), i).flatMap((d) => d.questions.map(key)));
      repeated += day.questions.filter((q) => before.has(key(q))).length;
    });
    return share(repeated, questions.length);
  };
  // asked above what some student has passed or beyond what is open to them
  const beyond = days.filter((d) =>
    reach.some((student) => {
      const r = student.get(d.substage);
      return !r || (!r.done && Math.max(...d.levels) > Math.max(1, r.level - 1));
    }),
  ).length;
  const families = count(questions.map((q) => `${q.substage}:${q.evidence?.family ?? '?'}`));
  const kinds = count(questions.map((q) => q.question.kind));
  const answers = count(questions.flatMap((q) => (hasOptions(q.question) ? [q.question.correctIndex] : [])));
  const modality = count(questions.map((q) => q.evidence?.modality ?? 'visual'));
  return {
    days: days.length,
    distinctParts: new Set(parts).size,
    sameAsYesterday,
    longestRun,
    levels: Object.fromEntries(count(days.map((d) => d.levels.join('+')))),
    daysBeyondTheClass: beyond,
    distinctFamilies: families.size,
    topFamilyShare: share(Math.max(...families.values()), questions.length),
    familiesPerDay:
      Math.round(
        (10 * days.reduce((n, d) => n + new Set(d.questions.map((q) => q.evidence?.family)).size, 0)) / days.length,
      ) / 10,
    kinds: Object.fromEntries(kinds),
    distinctQuestions: share(new Set(questions.map(fingerprint)).size, questions.length),
    sameQuestionWithin7Days: repeatedWithin(fingerprint),
    sameSubjectWithin7Days: repeatedWithin(meaning),
    rightAnswerPlaces: Object.fromEntries([...answers].sort()),
    auditory: share(modality.get('auditory') ?? 0, questions.length),
    constructive: share(modality.get('constructive') ?? 0, questions.length),
  };
}

/** The trail of homologação: every stage with a part built open (`STAGE_AVAILABILITY=implemented`). */
export const HOMOLOGATION_TRAIL = trailFor(
  STAGES.filter((s) => s.substages.some((p) => p.assetsReady)).map((s) => s.id as StageId),
);

/** A class of the simulation: its trail and what its students have on each day. */
export interface ClassScenario {
  readonly name: string;
  readonly trail: readonly Stage[];
  readonly reach: (day: number) => StudentReach[];
}

/** Classes at different points of the trail, one moving on during the days. */
export function scenarios(): ClassScenario[] {
  const T = TRAIL_T1_T4;
  const H = HOMOLOGATION_TRAIL;
  const t2 = partsOf(T, 'T2').filter((p) => p !== 'T2.8');
  return [
    { name: 'new class (T1.1)', trail: T, reach: () => classAt(T, [{ done: [] }, { done: [] }]) },
    {
      name: 'middle of T1',
      trail: T,
      reach: () =>
        classAt(T, [
          { done: partsOf(T, 'T1').slice(0, 4), playing: ['T1.5', 2] },
          { done: partsOf(T, 'T1').slice(0, 2), playing: ['T1.3', 1] },
        ]),
    },
    {
      name: 'in T2',
      trail: T,
      reach: () =>
        classAt(T, [
          { done: [...partsOf(T, 'T1'), 'T2.1', 'T2.2', 'T2.3'], playing: ['T2.4', 2] },
          { done: [...partsOf(T, 'T1'), 'T2.1', 'T2.2'], playing: ['T2.3', 2] },
        ]),
    },
    {
      name: 'end of T3',
      trail: T,
      reach: () =>
        classAt(T, [
          { done: [...partsOf(T, 'T1', 'T2'), ...partsOf(T, 'T3').slice(0, 6)], playing: ['T3.7', 1] },
          { done: [...partsOf(T, 'T1', 'T2'), ...partsOf(T, 'T3').slice(0, 5)], playing: ['T3.6', 2] },
        ]),
    },
    {
      name: 'T1 to T4 done',
      trail: T,
      reach: () =>
        classAt(T, [{ done: partsOf(T, 'T1', 'T2', 'T3', 'T4') }, { done: partsOf(T, 'T1', 'T2', 'T3', 'T4') }]),
    },
    {
      name: 'homologação, T5 under way',
      trail: H,
      reach: () =>
        classAt(H, [
          { done: [...partsOf(H, 'T1', 'T2', 'T3', 'T4'), 'T5.1', 'T5.2'], playing: ['T5.3', 3] },
          { done: [...partsOf(H, 'T1', 'T2', 'T3', 'T4'), 'T5.1'], playing: ['T5.2', 3] },
        ]),
    },
    {
      name: 'moving on in T2 (a part every 9 days)',
      trail: T,
      reach: (day) => {
        const k = Math.min(t2.length - 1, Math.floor(day / 9));
        const behind = Math.max(0, k - 1);
        return classAt(T, [
          { done: [...partsOf(T, 'T1'), ...t2.slice(0, k)], playing: [t2[k]!, 1 + (day % 3)] },
          { done: [...partsOf(T, 'T1'), ...t2.slice(0, behind)], playing: [t2[behind]!, 1] },
        ]);
      },
    },
  ];
}

/** The days of challenge of a class, from a date, each one knowing the parts asked before. */
export function simulate(scenario: ClassScenario, classroomId: string, from: string, days: number): ChallengeDay[] {
  const out: ChallengeDay[] = [];
  const asked = new Map<string, string>();
  for (let d = 0; d < days; d++) {
    const date = dayAfter(from, d);
    const plan = planDailyChallenge(scenario.trail, scenario.reach(d), classroomId, date, asked);
    if (!plan) throw new Error(`${scenario.name}: no challenge on ${date}`);
    asked.set(plan.substage, date);
    out.push({ ...plan, questions: drawDailyChallenge(plan, classroomId, date) });
  }
  return out;
}
