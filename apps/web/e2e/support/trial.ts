import { gameOf } from '@clube/games';
import { type PitchedNote, diatonicShift, midiOf } from '@clube/theory';
import { ptBR } from '@clube/i18n';
import { type APIRequestContext, type Page, type TestInfo, expect } from '@playwright/test';
import { E2E_API_URL } from '../../playwright.config';
import { giveAnswer, rightAnswers } from './answers';

/** A question as the API sends it (the fields these tests read). */
export interface Question {
  kind: string;
  cards?: { note: { letter: string }; letter: string }[];
  pairCards?: { note: { letter: string } }[];
  partners?: { note: { letter: string } }[];
  ask?: string;
  names?: string[];
  notes?: { letter: string }[];
  prompt?: { type?: string; clefSign?: string; note?: { letter: string; octave: number } };
  start?: number;
  minStep?: number;
  maxStep?: number;
}

/**
 * Tells apart the e-mails of tests that start at the same moment: several tests of one part run
 * in parallel in the same project, and the time alone gave two of them the same e-mail (409).
 */
export const uniqueTag = (info: TestInfo) =>
  `${info.project.name}-${info.testId.slice(-8)}-${info.repeatEachIndex}-${info.retry}-${Date.now()}`;

/** A new teacher, signed in on the page, opens a trial round of a part. */
export async function tryRound(
  page: Page,
  request: APIRequestContext,
  info: TestInfo,
  part: string,
  level = 1,
  seed?: number,
  version?: '2.0',
): Promise<{ sessionId: string; questions: Question[] }> {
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
  // a fixed seed plays a known round (the test API runs with PREVIEW_PARTS)
  if (seed !== undefined) {
    await page.route('**/trial-rounds', (route) =>
      route.continue({ postData: JSON.stringify({ ...route.request().postDataJSON(), seed }) }),
    );
  }
  const opened = page.waitForResponse((r) => r.url().includes('trial-rounds') && r.request().method() === 'POST');
  await page.goto(
    `/teacher/classrooms/${classroom.id}/try/${part}/play?level=${level}${version ? `&version=${version}` : ''}`,
  );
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
