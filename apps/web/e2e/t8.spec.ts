import { T8, type ScaleItem } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { belongsToMajor, midiOf } from '@clube/theory';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';

/*
 * T8 · Escala maior, open as in homologação (the test API runs with STAGE_AVAILABILITY=implemented).
 * One round all right on the screen for every level (every mechanic of the stage: Relâmpago, Ache o
 * erro, Ache no instrumento with a whole scale built on the keys, Ponha na pauta with the tonic
 * written, Pares of degrees, Monte a sequência of names, steps, signs and melodies, and the sounds);
 * then the answers that need more than the right one: a melody right by its conditions, the bank of
 * names and signs, a scale built from a shifted start, and the cards of a part.
 */

const LEVELS = T8.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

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

test('EM61: another melody that keeps the conditions is right too, not only the one stored', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T8.9', 2);
  const at = questions.findIndex((q) => q.kind === 'scaleSequence' && q.ask === 'melody');
  test.skip(at < 0, 'no EM61 in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'scaleSequence' || !('order' in answer)) throw new Error('EM61');
  // every other melody of the bank that keeps the rules: in the scale, always the asked way, to the end
  const tonic = question.scale!;
  const accidental = tonic.sign === 'sharp' ? 1 : tonic.sign === 'flat' ? -1 : 0;
  const pitch = (item: ScaleItem | null) => (item?.kind === 'name' ? midiOf(item.note) : NaN);
  const inScale = (item: ScaleItem) =>
    item.kind === 'name' && belongsToMajor({ letter: tonic.letter, accidental }, item.note.note);
  const ways = (a: number, b: number) => (question.direction === 'up' ? b > a : b < a);
  const empty = question.slots.flatMap((s, i) => (s === null ? [i] : []));
  const valid = (order: number[]) => {
    const row = question.slots.map((s) => s);
    empty.forEach((place, i) => (row[place] = question.bank[order[i]!]!));
    return (
      order.every((card) => inScale(question.bank[card]!)) &&
      row.every((item, i) => i === 0 || ways(pitch(row[i - 1]!), pitch(item)))
    );
  };
  const cards = question.bank.map((_, i) => i);
  const others = cards
    .flatMap((a) => cards.map((b) => [a, b]))
    .filter((order) => empty.length === 2 && valid(order) && order.join() !== answer.order.join());
  test.skip(others.length === 0, 'only one melody fits this bank');
  await giveAnswer(page, question, { order: others[0]! });
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('EM25: the sign is chosen apart, then the name; a wrong sign is never ✓', async ({ page, request }, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T8.4', 1);
  const at = questions.findIndex((q) => q.kind === 'scaleSequence' && q.spelling);
  test.skip(at < 0, 'no EM25 in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'scaleSequence' || !('order' in answer)) throw new Error('EM25');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  await expect(ready).toBeDisabled();
  // every place with its letter, but with no sign at all
  const letters = answers.getByRole('group', { name: ptBR.scale.sequence.letters }).getByRole('button');
  for (const item of answer.order) {
    const card = question.bank[item]!;
    if (card.kind !== 'name') throw new Error('names');
    await letters.nth('CDEFGAB'.indexOf(card.note.note.letter)).click();
  }
  await expect(ready).toBeEnabled();
  await fits(page, info);
  await ready.click();
  const altered = answer.order.some((item) => {
    const card = question.bank[item]!;
    return card.kind === 'name' && card.note.note.accidental !== 0;
  });
  await expect(page.getByRole('status')).toHaveAttribute('data-result', altered ? /partial|wrong/ : 'correct');
  await fits(page, info);
});

test('a whole scale on the keys: every step from the key before; the same steps from another key are not ✓', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T8.2', 3);
  const at = questions.findIndex((q) => q.kind === 'find' && q.prompt.type === 'scalePath');
  test.skip(at < 0, 'no scale on the keys in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'find' || !('keys' in answer)) throw new Error('a scale on the keys');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  // the same steps a semitone higher, when every key is on the keyboard: a shifted path, not the scale
  const shifted = answer.keys.map((k) => k + 1);
  const onKeys = await answers.locator(`button[data-midi="${shifted.at(-1)}"]`).count();
  test.skip(onKeys === 0, 'the shifted path leaves the keyboard');
  for (const key of shifted) await answers.locator(`button[data-midi="${key}"]`).click();
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', /partial|wrong/);
  await fits(page, info);
});

test('the cards of a part: one per level, with a drawing and a sound to hear', async ({ page, request }, info) => {
  await tryRound(page, request, info, 'T8.4', 1);
  await page.goto(page.url().replace(/\/play.*$/, '/card'));
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T8[4].title })).toBeVisible();
  for (const card of ['T8_4_N1', 'T8_4_N2'] as const)
    await expect(page.getByRole('heading', { name: ptBR.pitch.cards[card].title })).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.pitch.cards.listen })).toHaveCount(2);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
