import { T10 } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';

/*
 * T10 · Intervalos, open as in homologação (the test API runs with STAGE_AVAILABILITY=implemented).
 * One round all right on the screen for every level (every mechanic of the stage), then what is new:
 * a wrong card with its feedback, the keys that wait for the sound, and the cards of a part.
 */

const LEVELS = T10.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

for (const [part, level] of LEVELS) {
  test(`${part} level ${level}: a round all right fits the screen`, async ({ page, request }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

test('a whole round wrong or right keeps the feedback clear of the answers (names, staves and cards)', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId } = await tryRound(page, request, info, 'T10.6', 2);
  const right = await rightAnswers(sessionId);
  for (const { question, answer } of right) {
    const wrong =
      'optionIndex' in answer && 'options' in question
        ? { optionIndex: (answer.optionIndex + 1) % question.options.length }
        : answer;
    await giveAnswer(page, question, wrong);
    await expect(page.getByRole('status')).toBeVisible();
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
});

test('the second note by ear: the keys wait for the sound to end, and choosing one plays nothing', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T10.9', 5);
  const at = questions.findIndex((q) => q.kind === 'find');
  const right = await rightAnswers(sessionId);
  for (let i = 0; i < at; i++) {
    await giveAnswer(page, right[i]!.question, right[i]!.answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  await expect(page.getByRole('heading', { name: /^A primeira nota é/ })).toBeVisible();
  await expect(page.getByText(ptBR.listen.hearToTheEnd)).toHaveCount(0);
  await giveAnswer(page, right[at]!.question, right[at]!.answer);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('the cards of a part: one per level, with two notes on a staff and a sound to hear', async ({
  page,
  request,
}, info) => {
  await tryRound(page, request, info, 'T10.6', 1);
  await page.goto(page.url().replace(/\/play.*$/, '/card'));
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T10[6].title })).toBeVisible();
  for (const card of ['T10_6_N1', 'T10_6_N2', 'T10_6_N3'] as const)
    await expect(page.getByRole('heading', { name: ptBR.pitch.cards[card].title })).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.pitch.cards.listen })).toHaveCount(3);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
