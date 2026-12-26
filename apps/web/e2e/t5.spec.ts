import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryPart, tryRound } from './support/trial';

/*
 * T5 · Figuras e pausas, open as in homologação (the test API runs with
 * STAGE_AVAILABILITY=implemented). One round all right on the screen for each mechanic, the
 * mistakes of the two built answers, the cards of a part, and a student reaching it on the trail.
 */

const LEVELS: readonly [string, number, string][] = [
  ['T5.1', 1, 'pulse by ear'],
  ['T5.2', 3, 'figures and stems'],
  ['T5.3', 3, 'lengths'],
  ['T5.4', 2, 'double, half and groups'],
  ['T5.5', 2, 'rests'],
  ['T5.6', 3, 'Complete os tempos with a rest'],
  ['T5.7', 3, 'rhythm by ear and built'],
  ['T5.8', 1, 'review of the stage'],
];

for (const [part, level, about] of LEVELS) {
  test(`${part} level ${level} (${about}): a round all right fits the screen`, async ({ page, request }, info) => {
    const { sessionId } = await tryRound(page, request, info, part, level);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

// an iPhone in Safari: 390 wide, but the browser's bars leave ~664 of the 844 to the page
test('T5.1 on a short phone, every answer wrong: the feedback covers no answer', async ({ page, request }, info) => {
  test.skip(!info.project.name.includes('phone'), 'phones only');
  test.slow();
  await page.setViewportSize({ width: info.project.name === 'phone-360' ? 360 : 390, height: 664 });
  const { sessionId } = await tryRound(page, request, info, 'T5.1', 1);
  for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    if (!('optionIndex' in answer) || !('options' in question)) throw new Error('T5.1 answers with options');
    await giveAnswer(page, question, { optionIndex: (answer.optionIndex + 1) % question.options.length });
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
});

test('Complete os tempos: a line one beat short is ~, and a right way shows', async ({ page, request }, info) => {
  const questions = await tryPart(page, request, info, 'T5.6', 1);
  const fill = questions.findIndex((q) => q.kind === 'fill');
  expect(fill).toBeGreaterThanOrEqual(0);
  for (let i = 0; i < fill; i++) {
    await page.getByRole('region', { name: ptBR.round.answersRegion }).getByRole('button').first().click();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  const question = questions[fill]!;
  if (question.kind !== 'fill') throw new Error('not a fill');
  await expect(page.getByRole('heading', { name: /^Complete/ })).toBeVisible();
  const bank = page.getByRole('group', { name: ptBR.rhythm.labels.bank }).getByRole('button');
  await expect(bank).toHaveCount(question.bank.length);
  // the shortest piece in every place: never the total asked (O12 asks at least 2 beats)
  const units = question.bank.map((p) => ({ whole: 16, half: 8, quarter: 4, eighth: 2, sixteenth: 1 })[p.figure]);
  const shortest = units.indexOf(Math.min(...units));
  const ready = page.getByRole('button', { name: ptBR.sequence.ready });
  for (let i = 0; i < question.pieces; i++) {
    await expect(ready).toBeDisabled();
    await bank.nth(shortest).click();
  }
  await fits(page, info);
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', /partial|wrong/);
  await expect(page.getByText(ptBR.rhythm.feedback.fillExample)).toBeVisible();
  await fits(page, info);
});

test('Monte o ritmo: a wrong rhythm shows the right card under each place, and the cards wait for the sound', async ({
  page,
  request,
}, info) => {
  const questions = await tryPart(page, request, info, 'T5.7', 3);
  const at = questions.findIndex((q) => q.kind === 'rhythmSequence');
  expect(at).toBeGreaterThanOrEqual(0);
  for (let i = 0; i < at; i++) {
    const first = page.getByRole('region', { name: ptBR.round.answersRegion }).getByRole('button').first();
    await expect(first).toBeEnabled();
    await first.click();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  const question = questions[at]!;
  if (question.kind !== 'rhythmSequence') throw new Error('not a rhythm sequence');
  const cards = page.getByRole('group', { name: ptBR.rhythm.labels.cards }).getByRole('button');
  await expect(cards).toHaveCount(4);
  // the pausa de semínima in every place: no rhythm of the bank is all silence
  const rest = question.cards.indexOf('quarterRest');
  await expect(cards.nth(rest)).toBeEnabled();
  for (let i = 0; i < question.places; i++) await cards.nth(rest).click();
  await fits(page, info);
  await page.getByRole('button', { name: ptBR.sequence.ready }).click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', /partial|wrong/);
  await expect(page.getByRole('button', { name: ptBR.rhythm.feedback.yourLine })).toBeVisible();
  await fits(page, info);
});

test('the cards of a part: one per level, with a drawing and, by ear, a sound to hear', async ({
  page,
  request,
}, info) => {
  await tryRound(page, request, info, 'T5.7', 1);
  const card = page.url().replace(/\/play.*$/, '/card');
  await page.goto(card);
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T5[7].title })).toBeVisible();
  for (const objective of ['O15', 'O16', 'O17'] as const) {
    await expect(page.getByRole('heading', { name: ptBR.rhythm.cards[objective].title })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: ptBR.rhythm.cards.listen })).toHaveCount(3);
});
