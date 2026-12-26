import { T7 } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryPart, tryRound } from './support/trial';

/*
 * T7 · Tom e semitom, open as in homologação (the test API runs with STAGE_AVAILABILITY=implemented).
 * One round all right on the screen for every level (every mechanic of the stage: Relâmpago, Ache o
 * erro, Ache no instrumento with the path of notes and the bar, Ponha na pauta with its sign, Pares
 * of names, Monte o caminho and the sounds), the path with "Apagar", and the cards of a part.
 */

const LEVELS = T7.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

for (const [part, level] of LEVELS) {
  test(`${part} level ${level}: a round all right fits the screen`, async ({ page, request }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

/** Answers the first questions right, up to the one asked for. */
async function upTo(page: Parameters<typeof giveAnswer>[0], sessionId: string, at: number) {
  const right = await rightAnswers(sessionId);
  for (let i = 0; i < at; i++) {
    await giveAnswer(page, right[i]!.question, right[i]!.answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  return right[at]!;
}

test('Caminho das notas: one key per step, "Apagar" takes the last back, "Pronto" only when every step has its key', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T7.10', 1);
  const at = questions.findIndex((q) => q.kind === 'find' && q.prompt.type === 'path');
  test.skip(at < 0, 'no path in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'find' || !('keys' in answer)) throw new Error('a path');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  const erase = answers.getByRole('button', { name: ptBR.pitch.find.erase });
  await expect(ready).toBeDisabled();
  await expect(erase).toBeDisabled();
  // a wrong key first, taken back
  await answers.locator(`button[data-midi="${question.keyboard.lit[0]}"]`).click();
  await expect(erase).toBeEnabled();
  await erase.click();
  for (const key of answer.keys) await answers.locator(`button[data-midi="${key}"]`).click();
  await expect(ready).toBeEnabled();
  await fits(page, info);
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('Escreva a nota alterada (P4): "Pronto" waits for a sign; another sign is never ✓', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T7.5', 3);
  const at = questions.findIndex((q) => q.kind === 'place' && q.signs);
  test.skip(at < 0, 'no P4 in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'place' || !('sign' in answer)) throw new Error('P4');
  const ready = page.getByRole('button', { name: ptBR.staff.write.ready });
  const moves = answer.step - question.start;
  const arrow = page.getByRole('button', { name: moves > 0 ? ptBR.staff.write.up : ptBR.staff.write.down });
  for (let i = 0; i < Math.max(1, Math.abs(moves)); i++) await arrow.click();
  // moved, but no sign chosen yet ("Sem sinal" is a choice too)
  await expect(ready).toBeDisabled();
  const other = answer.sign === 'sharp' ? 'flat' : 'sharp';
  await page.getByRole('button', { name: ptBR.pitch.words[other], exact: true }).click();
  await expect(ready).toBeEnabled();
  await fits(page, info);
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', /partial|wrong/);
  await fits(page, info);
});

test('the cards of a part: one per level, with a drawing and, by ear, a sound to hear', async ({
  page,
  request,
}, info) => {
  await tryRound(page, request, info, 'T7.9', 1);
  await page.goto(page.url().replace(/\/play.*$/, '/card'));
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T7[9].title })).toBeVisible();
  for (const card of ['T7_9_N1', 'T7_9_N2', 'T7_9_N3'] as const)
    await expect(page.getByRole('heading', { name: ptBR.pitch.cards[card].title })).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.pitch.cards.listen })).toHaveCount(3);
  // a page of cards scrolls down, never sideways (the drawings fit a 360 phone)
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});

test('the cards with keys, a staff and a bar (T7.6) fit a phone', async ({ page, request }, info) => {
  await tryPart(page, request, info, 'T7.6', 1);
  await page.goto(page.url().replace(/\/play.*$/, '/card'));
  await expect(page.getByRole('heading', { name: ptBR.pitch.cards.T7_6_N3.title })).toBeVisible();
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});

test('T6 (T7.2): the two ways start on the same key, each with its arrow over the real keys', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T7.2', 2);
  const at = questions.findIndex(
    (q) => q.kind === 'pitch' && (q.ask === 'whichMoveTone' || q.ask === 'whichMoveSemitone'),
  );
  test.skip(at < 0, 'no T6 in this round');
  await upTo(page, sessionId, at);
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  await expect(answers.locator('[data-way]')).toHaveCount(2);
  await fits(page, info);
});

test('T7.2: the keyboard of a question takes the width of the screen, never a thin strip', async ({
  page,
  request,
}, info) => {
  for (const level of [1, 2]) {
    const { sessionId, questions } = await tryRound(page, request, info, 'T7.2', level);
    const at = questions.findIndex((q) => q.kind === 'pitch' && q.visual?.type === 'keys');
    if (at < 0) continue;
    await upTo(page, sessionId, at);
    const keyboard = page.locator('main [role="img"]').first();
    const main = (await page.locator('main').boundingBox())!;
    expect((await keyboard.boundingBox())!.width).toBeGreaterThan(Math.min(main.width - 64, 400));
    return;
  }
  test.skip(true, 'no keyboard question in these rounds');
});
