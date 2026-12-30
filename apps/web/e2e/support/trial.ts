import { gameOf } from '@clube/games';
import { type PitchedNote, diatonicShift, midiOf } from '@clube/theory';
import { ptBR } from '@clube/i18n';
import { type APIRequestContext, type Page, type TestInfo, expect } from '@playwright/test';
import { E2E_API_URL } from '../../playwright.config';
import { type PublicQuestion, type TrailAnswer, type TrailQuestion } from '@clube/games';
import { giveAnswer, rightAnswers } from './answers';

/** A question as the API sends it: the contract of `@clube/games`, as the screens get it. */
export type Question = PublicQuestion;

/**
 * Tells apart the e-mails of tests that start at the same moment: several tests of one part run
 * in parallel in the same project, and the time alone gave two of them the same e-mail (409).
 */
export const uniqueTag = (info: TestInfo) =>
  `${info.project.name}-${info.testId.slice(-8)}-${info.repeatEachIndex}-${info.retry}-${Date.now()}`;

/**
 * The sounds of whole rounds wait 20 times less (`src/audio/sound-clock.ts`): the answers still
 * stay closed until each sound ends, only the end comes sooner. Before the page loads.
 */
export const fastSounds = (page: Page) =>
  page.addInitScript(() => ((window as { __clubeSoundTime?: number }).__clubeSoundTime = 0.05));

/**
 * A new teacher, signed in on the page, opens a trial round of a part. The sounds wait less
 * (`fastSounds`), unless `realTime`: the tests of listening itself hear in real time.
 */
export async function tryRound(
  page: Page,
  request: APIRequestContext,
  info: TestInfo,
  part: string,
  level = 1,
  seed?: number,
  { realTime = false }: { realTime?: boolean } = {},
): Promise<{ sessionId: string; questions: Question[] }> {
  if (!realTime) await fastSounds(page);
  const post = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
    return response.json();
  };
  const teacher = await post('/auth/teachers/register', {
    name: 'Bia',
    email: `trial-${part}-${uniqueTag(info)}@test.local`,
    password: 'uma senha longa',
  });
  const school = await post('/schools', { name: 'Escola' }, teacher.accessToken);
  const classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher.accessToken);
  await page.addInitScript((session) => {
    localStorage.setItem('clube.session', session);
    localStorage.setItem('clube.volumeChecked', '1');
  }, JSON.stringify(teacher));
  // a fixed seed plays a known round (the test API runs with STAGE_AVAILABILITY=implemented)
  if (seed !== undefined) {
    await page.route('**/trial-rounds', (route) =>
      route.continue({ postData: JSON.stringify({ ...route.request().postDataJSON(), seed }) }),
    );
  }
  const opened = page.waitForResponse((r) => r.url().includes('trial-rounds') && r.request().method() === 'POST');
  await page.goto(`/teacher/classrooms/${classroom.id}/try/${part}/play?level=${level}`);
  return (await (await opened).json()) as { sessionId: string; questions: Question[] };
}

/** The same, for its questions alone. */
export const tryPart = async (...args: Parameters<typeof tryRound>) => (await tryRound(...args)).questions;

/** The white key next to a key on the keyboard shown (above it, or below at the top). */
export function nextWhite(keyboard: { first: PitchedNote; whiteKeys: number }, key: number): number {
  const keys = Array.from({ length: keyboard.whiteKeys }, (_, i) => midiOf(diatonicShift(keyboard.first, i)));
  const at = keys.indexOf(key);
  return keys[at + 1] ?? keys[at - 1]!;
}

/** Nothing scrolls on a phone, and no answer is under the feedback. */
export async function fits(page: Page, info: TestInfo) {
  if (!info.project.name.includes('phone')) return;
  const size = await page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    covered:
      Math.max(0, ...[...document.querySelectorAll('section button')].map((b) => b.getBoundingClientRect().bottom)) -
      (document.querySelector('[role=status]')?.getBoundingClientRect().top ?? window.innerHeight),
  }));
  expect(Math.max(size.down, size.sideways, size.covered)).toBeLessThanOrEqual(0);
}

/** Plays the 10 questions of a round on the screen, all right, and stops at its result. */
export async function playRound(page: Page, info: TestInfo, sessionId: string): Promise<Set<string>> {
  const questions = await rightAnswers(sessionId);
  expect(questions).toHaveLength(10);
  for (const [i, { question, answer }] of questions.entries()) {
    const where = `question ${i + 1}, ${question.kind}`;
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` }), where).toBeVisible();
    await fits(page, info);
    await giveAnswer(page, question, answer);
    await expect(page.getByRole('status'), where).toHaveAttribute('data-result', 'correct');
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  return new Set(questions.map(({ question }) => gameOf(question)));
}

/**
 * Gives the session of each new round the page opens (trail, trial, Desafio or Revisão): the
 * screens never get the answers, so the tests read them from the database by this id.
 */
export function trackRounds(page: Page): () => Promise<string> {
  let last: string | undefined;
  page.on('response', async (response) => {
    if (response.request().method() !== 'POST') return;
    const body = (await response.json().catch(() => undefined)) as
      { sessionId?: string; questions?: unknown } | undefined;
    if (body?.sessionId && Array.isArray(body.questions)) last = body.sessionId;
  });
  const taken = new Set<string>();
  // each call waits for a round not given before: the next page's round, never the last one again
  return async () => {
    await expect.poll(() => last !== undefined && !taken.has(last), { message: 'a new round opened' }).toBe(true);
    taken.add(last!);
    return last!;
  };
}

/** A wrong answer of the same shape, when the type has one (else the right one). */
export function wrongAnswer(question: TrailQuestion, answer: TrailAnswer): TrailAnswer {
  if ('optionIndex' in answer && 'options' in question)
    return { optionIndex: (answer.optionIndex + 1) % question.options.length };
  // the same cards one place over: never all in place (a melody never repeats one note only)
  if ('names' in answer && question.kind === 'sequence') return { names: [...answer.names.slice(1), answer.names[0]!] };
  if ('pairs' in answer) return { pairs: [...answer.pairs.slice(1), answer.pairs[0]!] };
  if ('notes' in answer)
    return { notes: answer.notes.map((n) => ({ ...n, sign: n.sign === 'sharp' ? 'flat' : 'sharp' })) };
  if ('order' in answer && question.kind === 'scaleSequence') {
    const { filled } = question;
    // a row to change: another card than the right one and than the one it starts with
    if (filled)
      return {
        order: answer.order.map((card, i) => question.bank.findIndex((_, c) => c !== card && c !== filled[i])),
      };
    return { order: [...answer.order.slice(1), answer.order[0]!] };
  }
  if ('step' in answer && question.kind === 'place')
    return { step: answer.step + 1 <= question.maxStep ? answer.step + 1 : answer.step - 1 };
  if ('keys' in answer && (question.kind === 'find' || question.kind === 'keySequence')) {
    const { first, whiteKeys, lit } = question.keyboard;
    const near = answer.keys.map((key) => nextWhite(question.keyboard, key));
    if (question.kind === 'keySequence' || !question.multiSelect || new Set(near).size === near.length)
      return { keys: near };
    // keys chosen together: a key tapped twice is not chosen
    const free = Array.from({ length: whiteKeys }, (_, i) => midiOf(diatonicShift(first, i))).filter(
      (key) => !question.targets.includes(key) && !lit.includes(key),
    );
    return { keys: free.slice(0, answer.keys.length) };
  }
  return answer;
}

/** Answers the question on the screen as a student does, in the way its type asks for. */
export async function answerOnScreen(page: Page, sessionId: string, position: number, right = true): Promise<void> {
  const { question, answer } = (await rightAnswers(sessionId))[position]!;
  await giveAnswer(page, question, right ? answer : wrongAnswer(question, answer));
}
