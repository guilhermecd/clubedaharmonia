import { T9 } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';

/*
 * T9 · Armaduras de clave, open as in homologação (the test API runs with STAGE_AVAILABILITY=implemented).
 * One round all right on the screen for every level (every mechanic of the stage: Relâmpago and Ache o
 * erro with key signatures, the notes chosen together, Ache no instrumento under a key signature,
 * Ponha na pauta of a key signature and of notes under one, Pares, Monte a sequência and the sounds);
 * then the writing of a key signature: nothing tells its number of signs, a sign is moved, put in
 * another order, taken out and undone, and an empty one is sent with its own button.
 */

const LEVELS = T9.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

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

test('a key signature is written sign by sign: moved, reordered, taken out and undone; no slot tells its size', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T9.5', 1);
  const at = questions.findIndex((q) => q.kind === 'keySignature' && q.ask === 'build');
  test.skip(at < 0, 'no key signature to build in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'keySignature' || !('keySigns' in answer)) throw new Error('AC31');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.keysig.write.ready });
  const empty = answers.getByRole('button', { name: ptBR.keysig.write.empty });
  const undo = answers.getByRole('button', { name: ptBR.keysig.write.undo });
  // nothing written: "Pronto" waits, the empty key signature is a choice of its own
  await expect(ready).toBeDisabled();
  await expect(empty).toBeEnabled();
  await expect(answers.getByRole('group', { name: ptBR.keysig.write.written })).toHaveCount(0);
  // two sharps on the middle line, the second taken out and undone, then moved up and put first
  await answers.getByRole('button', { name: ptBR.keysig.write.sharp }).click();
  await answers.getByRole('button', { name: ptBR.keysig.write.sharp }).click();
  const chips = answers.getByRole('group', { name: ptBR.keysig.write.written }).getByRole('button');
  await expect(chips).toHaveCount(2);
  await expect(empty).toBeDisabled();
  await answers.getByRole('button', { name: ptBR.keysig.write.remove }).click();
  await expect(chips).toHaveCount(1);
  await undo.click();
  await expect(chips).toHaveCount(2);
  await answers.getByRole('button', { name: ptBR.keysig.write.up }).click();
  await answers.getByRole('button', { name: ptBR.keysig.write.left }).click();
  await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
  await fits(page, info);
  // every sign taken out, then the right ones written: ✓ only for the convention taught
  await answers.getByRole('button', { name: ptBR.keysig.write.remove }).click();
  await answers.getByRole('button', { name: ptBR.keysig.write.remove }).click();
  await expect(ready).toBeDisabled();
  await giveAnswer(page, question, answer);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('an empty key signature is confirmed with its button; on a key signature with signs it is ✗', async ({
  page,
  request,
}, info) => {
  const { sessionId, questions } = await tryRound(page, request, info, 'T9.5', 1);
  const at = questions.findIndex((q) => q.kind === 'keySignature' && q.ask === 'build');
  test.skip(at < 0, 'no key signature to build in this round');
  const { question, answer } = await upTo(page, sessionId, at);
  if (question.kind !== 'keySignature' || !('keySigns' in answer)) throw new Error('AC31');
  await page
    .getByRole('region', { name: ptBR.round.answersRegion })
    .getByRole('button', { name: ptBR.keysig.write.empty })
    .click();
  await expect(page.getByRole('status')).toHaveAttribute(
    'data-result',
    answer.keySigns.length === 0 ? 'correct' : 'wrong',
  );
  await fits(page, info);
});

test('the cards of a part: one per level, with a key signature drawn and a sound to hear', async ({
  page,
  request,
}, info) => {
  await tryRound(page, request, info, 'T9.7', 1);
  await page.goto(page.url().replace(/\/play.*$/, '/card'));
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T9[7].title })).toBeVisible();
  for (const card of ['T9_7_N1', 'T9_7_N2', 'T9_7_N3', 'T9_7_N4'] as const)
    await expect(page.getByRole('heading', { name: ptBR.pitch.cards[card].title })).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.pitch.cards.listen })).toHaveCount(4);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
