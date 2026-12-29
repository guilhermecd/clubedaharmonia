import { T11 } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { type Page, expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';

/*
 * T11 · Escalas menores, open as in homologação (the test API runs with STAGE_AVAILABILITY=implemented).
 * One round all right on the screen for every level (every mechanic of the stage), then what is new:
 * the wrong answers of the widest cards, the motif with many right ways, the note after a bar line and
 * the cards of a part. The seed is fixed, so a failure is always the same round: T11_SEED=n plays another.
 */
const SEED = Number(process.env.T11_SEED ?? 11);
const LEVELS = T11.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

for (const [part, level] of LEVELS) {
  test(`${part} level ${level}: a round all right fits the screen (seed ${SEED})`, async ({ page, request }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, SEED);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

/** Answers the first questions right, up to the one asked for. */
async function upTo(page: Page, sessionId: string, at: number) {
  const right = await rightAnswers(sessionId);
  for (let i = 0; i < at; i++) {
    await giveAnswer(page, right[i]!.question, right[i]!.answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  return right[at]!;
}

for (const [part, level] of [
  ['T11.1', 2],
  ['T11.6', 3],
  ['T11.7', 1],
  ['T11.8', 3],
] as const) {
  test(`${part} level ${level}: a wrong answer keeps the feedback clear of the answers (seed ${SEED})`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, SEED);
    for (const { question, answer } of await rightAnswers(sessionId)) {
      const wrong =
        'optionIndex' in answer && 'options' in question
          ? { optionIndex: (answer.optionIndex + 1) % question.options.length }
          : 'order' in answer
            ? { order: answer.order.map((_, i) => (i === 0 ? 0 : answer.order[i]!)) }
            : answer;
      await giveAnswer(page, question, wrong);
      await expect(page.getByRole('status')).toBeVisible();
      await fits(page, info);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
  });
}

test('a motif: each place says its degrees, and another right way than the stored one is right too', async ({
  page,
  request,
}, info) => {
  test.slow();
  const round = await tryRound(page, request, info, 'T11.9', 2, SEED);
  const at = round.questions.findIndex((q) => q.kind === 'scaleSequence' && q.motif?.order === 'changing');
  expect(at).toBeGreaterThanOrEqual(0);
  const { question, answer } = await upTo(page, round.sessionId, at);
  if (question.kind !== 'scaleSequence' || !('order' in answer)) throw new Error('EMN44');
  await expect(page.getByText('3 ou 5')).toHaveCount(2);
  // 5 3 1 is stored: 3 5 1 keeps the same conditions
  const [a, b, c] = answer.order;
  await giveAnswer(page, question, { order: [b!, a!, c!] });
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('the note after a bar line is written with no sign, and its context stays drawn before the bar', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId, questions } = await tryRound(page, request, info, 'T11.7', 2, SEED);
  const at = questions.findIndex((q) => q.kind === 'place' && q.context?.bar);
  expect(at).toBeGreaterThanOrEqual(0);
  const { question, answer } = await upTo(page, sessionId, at);
  // the bar line of the staff to write on
  await expect(page.locator('.vf-barnote, .vf-stavebarline').first()).toBeAttached();
  expect(answer).toMatchObject({ sign: 'none' });
  await giveAnswer(page, question, answer);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await expect(page.getByRole('status')).toContainText(ptBR.minor.feedback.writeAfterBar);
  await fits(page, info);
});

test('the cards of a part: one per level, with its scale and a sound to hear', async ({ page, request }, info) => {
  await tryRound(page, request, info, 'T11.6', 1, SEED);
  await page.goto(page.url().replace(/\/play.*$/, '/card'));
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T11[6].title, exact: true })).toBeVisible();
  for (const card of ['T11_6_N1', 'T11_6_N2', 'T11_6_N3'] as const)
    await expect(page.getByRole('heading', { name: ptBR.pitch.cards[card].title })).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.pitch.cards.listen })).toHaveCount(3);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
