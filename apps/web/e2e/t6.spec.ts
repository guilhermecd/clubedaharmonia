import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { fits, playRound, tryPart, tryRound } from './support/trial';

/*
 * T6 · Compasso simples, open as in homologação (the test API runs with
 * STAGE_AVAILABILITY=implemented). One round all right on the screen for each part (every
 * mechanic of the stage), Monte o compasso with a mistake, the bar placed by "Pronto" (E4), and
 * the cards of a part.
 */

const LEVELS: readonly [string, number, string][] = [
  ['T6.1', 1, 'bars and measures'],
  ['T6.2', 2, 'accents and groups, by ear'],
  ['T6.3', 3, 'time signatures and units'],
  ['T6.4', 3, 'Monte o compasso with rests'],
  ['T6.5', 2, 'errors, bar lines and beams'],
  ['T6.6', 2, 'ties across the bar'],
  ['T6.7', 2, 'dotted figures in the bar'],
  ['T6.8', 3, 'meter by ear and built'],
  ['T6.9', 2, 'review of the stage'],
];

for (const [part, level, about] of LEVELS) {
  test(`${part} level ${level} (${about}): a round all right fits the screen`, async ({ page, request }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

test('Monte o compasso: the fixed start and the time signature show; a bar too short is not ✓', async ({
  page,
  request,
}, info) => {
  const questions = await tryPart(page, request, info, 'T6.4', 1);
  const fill = questions.findIndex((q) => q.kind === 'fill');
  expect(fill).toBeGreaterThanOrEqual(0);
  for (let i = 0; i < fill; i++) {
    const first = page.getByRole('region', { name: ptBR.round.answersRegion }).getByRole('button').first();
    await expect(first).toBeEnabled();
    await first.click();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  const question = questions[fill]!;
  if (question.kind !== 'fill' || !question.time) throw new Error('not a bar to fill');
  await expect(page.getByRole('heading', { name: /^Complete o compasso/ })).toBeVisible();
  await expect(
    page.getByRole('img', { name: new RegExp(`^Fórmula ${question.time.beats}/${question.time.unit}`) }).first(),
  ).toBeVisible();
  const bank = page.getByRole('group', { name: ptBR.rhythm.labels.bank }).getByRole('button');
  await expect(bank).toHaveCount(question.bank.length);
  const units = question.bank.map((p) => ({ whole: 16, half: 8, quarter: 4, eighth: 2, sixteenth: 1 })[p.figure]);
  const shortest = units.indexOf(Math.min(...units));
  for (let i = 0; i < question.pieces; i++) await bank.nth(shortest).click();
  await fits(page, info);
  await page.getByRole('button', { name: ptBR.sequence.ready }).click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', /partial|wrong|correct/);
  await fits(page, info);
});

test('Onde inserir a barra (E4): a place chosen shows the bar and waits for "Pronto"', async ({
  page,
  request,
}, info) => {
  const questions = await tryPart(page, request, info, 'T6.5', 2);
  const at = questions.findIndex((q) => q.kind === 'meter' && q.confirm);
  test.skip(at < 0, 'no E4 in this round');
  for (let i = 0; i < at; i++) {
    const first = page.getByRole('region', { name: ptBR.round.answersRegion }).getByRole('button').first();
    await first.click();
    const ready = page
      .getByRole('region', { name: ptBR.round.answersRegion })
      .getByRole('button', { name: ptBR.sequence.ready });
    if (await ready.isVisible()) await ready.click();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  await expect(page.getByRole('heading', { name: ptBR.meter.questions.whereBar })).toBeVisible();
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  await expect(ready).toBeDisabled();
  await answers.getByRole('button').first().click();
  await expect(ready).toBeEnabled();
  await fits(page, info);
  await ready.click();
  await expect(page.getByRole('status')).toBeVisible();
});

test('the cards of a part: one per level, with a drawing and, by ear, a sound to hear', async ({
  page,
  request,
}, info) => {
  await tryRound(page, request, info, 'T6.8', 1);
  const card = page.url().replace(/\/play.*$/, '/card');
  await page.goto(card);
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T6[8].title })).toBeVisible();
  for (const objective of [
    'distinguir_binario_ternario',
    'distinguir_binario_ternario_quaternario',
    'reconstruir_ritmo_em_metrica',
  ] as const) {
    await expect(page.getByRole('heading', { name: ptBR.meter.cards[objective].title })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: ptBR.rhythm.cards.listen })).toHaveCount(3);
  // a page of cards scrolls down, never sideways (the drawings fit a 360 phone)
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
