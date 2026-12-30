import { T12 } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { type Page, expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound, wrongAnswer } from './support/trial';

/*
 * T12 · Tríades e cifras, open as in homologação (the test API runs with STAGE_AVAILABILITY=implemented).
 * One round all right on the screen for every level (every mechanic of the stage), then what is new:
 * the wrong answers, the three notes written on one column, the note on ° and dim and the cards of a part. The seed is fixed, so a failure is always the same round: T12_SEED=n plays another.
 */
const SEED = Number(process.env.T12_SEED ?? 12);
const LEVELS = T12.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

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
  ['T12.1', 1],
  ['T12.7', 2],
  ['T12.7', 3],
  ['T12.7', 4],
  ['T12.8', 3],
  ['T12.9', 3],
  ['T12.10', 2],
] as const) {
  test(`${part} level ${level}: a wrong answer keeps the feedback clear of the answers (seed ${SEED})`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, SEED);
    for (const { question, answer } of await rightAnswers(sessionId)) {
      const wrong = wrongAnswer(question, answer);
      await giveAnswer(page, question, wrong);
      await expect(page.getByRole('status')).toBeVisible();
      await fits(page, info);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
  });
}

test('a chord on the staff: "Pronto" waits for the two notes and their signs, and "Desfazer" takes one move back', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId, questions } = await tryRound(page, request, info, 'T12.7', 4, SEED);
  const { question, answer } = await upTo(
    page,
    sessionId,
    questions.findIndex((q) => q.kind === 'place'),
  );
  if (question.kind !== 'place' || !('notes' in answer)) throw new Error('TR43');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const ready = button(ptBR.staff.write.ready);
  await expect(ready).toBeDisabled();
  await expect(ready).toBeInViewport();
  await button(ptBR.pitch.words.sharp).click();
  await page.keyboard.press('ArrowUp');
  await expect(ready).toBeDisabled();
  await button(ptBR.keysig.write.undo).click();
  await button(ptBR.keysig.write.undo).click();
  await expect(button(ptBR.keysig.write.undo)).toBeDisabled();
  await giveAnswer(page, question, { notes: [...answer.notes].reverse() });
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('° and dim: the note on three notes, or the one that says nothing explains the symbol', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId } = await tryRound(page, request, info, 'T12.7', 3, SEED);
  const texts = { threeNotes: ptBR.chord.context.threeNotes, unexplained: ptBR.chord.context.unexplained };
  let seen = 0;
  for (const { question, answer } of await rightAnswers(sessionId)) {
    const context =
      question.kind === 'chord' || question.kind === 'keyPairs'
        ? question.context
        : question.kind === 'find' && question.prompt.type === 'chord'
          ? question.prompt.context
          : undefined;
    for (const [key, text] of Object.entries(texts))
      await expect(page.getByText(text)).toHaveCount(key === context ? 1 : 0);
    if (context) seen++;
    await giveAnswer(page, question, answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  expect(seen).toBeGreaterThan(2);
});

for (const [part, count, sounds] of [
  [7, 4, 3],
  [8, 3, 3],
  [10, 2, 2],
] as const) {
  test(`the cards of T12.${part}: one per level, with a sound to hear`, async ({ page, request }, info) => {
    await tryRound(page, request, info, `T12.${part}`, 1, SEED);
    await page.goto(page.url().replace(/\/play.*$/, '/card'));
    await expect(page.getByRole('heading', { name: ptBR.trail.card.T12[part].title, exact: true })).toBeVisible();
    const cards = ptBR.pitch.cards as unknown as Record<string, { title: string }>;
    for (let n = 1; n <= count; n++)
      await expect(page.getByRole('heading', { name: cards[`T12_${part}_N${n}`]!.title, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: ptBR.pitch.cards.listen })).toHaveCount(sounds);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sideways).toBeLessThanOrEqual(0);
  });
}

/** The levels where "Pronto" sends the answer, and the staff over a wide keyboard that cut it on a laptop (T11.7). */
for (const [part, level] of [
  ['T12.1', 2],
  ['T12.4', 2],
  ['T12.7', 2],
  ['T12.7', 3],
  ['T12.7', 4],
  ['T12.8', 3],
  ['T12.9', 2],
  ['T11.7', 1],
] as const) {
  test(`${part} level ${level}: "Pronto" is whole on a phone, on its side and on a laptop`, async ({
    page,
    request,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'it sets its own screens');
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, SEED);
    const seen = new Set<string>();
    for (const { question, answer } of await rightAnswers(sessionId)) {
      const ready = page.getByRole('button', { name: ptBR.sequence.ready });
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(
        page.getByRole('region', { name: ptBR.round.answersRegion }).getByRole('button').first(),
      ).toBeVisible();
      if ((await ready.count()) > 0 && !seen.has(question.kind)) {
        seen.add(question.kind);
        // T11 on its side is outside this check: only the laptop was cut
        const phones =
          part === 'T11.7'
            ? []
            : ([
                [360, 800],
                [390, 844],
                [844, 390],
              ] as const);
        for (const [width, height] of [[1280, 800], ...phones] as const) {
          await page.setViewportSize({ width, height });
          await expect(ready, `${question.kind} ${width}×${height}`).toBeInViewport({ ratio: 1 });
        }
        await page.setViewportSize({ width: 1280, height: 800 });
      }
      await giveAnswer(page, question, answer);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
    expect(seen.size).toBeGreaterThan(0);
  });
}
