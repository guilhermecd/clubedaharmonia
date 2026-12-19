import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';
import type { TrailAnswer, TrailQuestion } from '@clube/games';

/** A wrong answer: the next option, a place next to the right one, or the names turned round. */
function wrongAnswer(question: TrailQuestion, answer: TrailAnswer): TrailAnswer {
  if ('optionIndex' in answer && 'options' in question) {
    return { optionIndex: (answer.optionIndex + 1) % question.options.length };
  }
  if ('step' in answer && question.kind === 'place') {
    // a place next to the right one, never where the note starts ("Pronto" waits for a move)
    const steps = [answer.step + 1, answer.step - 1, answer.step + 2, answer.step - 2];
    const step = steps.find((s) => s >= question.minStep && s <= question.maxStep && s !== question.start)!;
    return { step };
  }
  if ('names' in answer) return { names: [...answer.names.slice(1), answer.names[0]!] };
  // a white key next to each right one, on the keyboard (Dó4 is its first key)
  if ('keys' in answer) return { keys: answer.keys.map((k) => (k === 60 ? 62 : k - 1)) };
  throw new Error(`no wrong answer for ${question.kind}`);
}

/** T3 version 2.0, tried by a teacher before it is switched on (built part by part). */
const LEVELS = [
  ['T3.1', 1],
  ['T3.1', 2],
  ['T3.2', 1],
  ['T3.2', 2],
  ['T3.3', 1],
  ['T3.4', 1],
  ['T3.4', 2],
  ['T3.5', 1],
  ['T3.5', 2],
  ['T3.6', 1],
  ['T3.6', 2],
  ['T3.6', 3],
  ['T3.7', 1],
  ['T3.7', 2],
  ['T3.8', 1],
  ['T3.8', 2],
] as const;

for (const [part, level] of LEVELS) {
  for (const seed of [3, 8]) {
    test(`v2.0 ${part} level ${level}, seed ${seed}: the whole round fits, to the result`, async ({
      page,
      request,
    }, info) => {
      test.slow();
      const { sessionId } = await tryRound(page, request, info, part, level, seed, '2.0');
      await playRound(page, info, sessionId);
      await expect(page.getByRole('status')).toContainText('10 de 10');
    });
  }

  test(`v2.0 ${part} level ${level}, every answer wrong: the feedback covers nothing`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, 5, '2.0');
    for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
      await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
      await giveAnswer(page, question, wrongAnswer(question, answer));
      await expect(page.getByRole('status')).toHaveAttribute('data-result', /wrong|partial/);
      // a staff without a clef has no sound to hear again (T3.1, and its questions in the review)
      const listen = page.getByRole('status').getByRole('button', { name: ptBR.round.listenNote });
      await expect(listen).toHaveCount('silent' in question && question.silent ? 0 : 1);
      await fits(page, info);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
  });
}

test('CT: two keyboards to choose from, the same keys numbered in both orders', async ({ page, request }, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T3.2', 1, 3, '2.0');
  const questions = await rightAnswers(sessionId);
  const at = questions.findIndex(({ question }) => question.kind === 'staffText' && question.ask === 'keyOrder');
  expect(at).toBeGreaterThanOrEqual(0);
  for (const [i, { question, answer }] of questions.slice(0, at).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    await giveAnswer(page, question, answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  await expect(page.getByRole('heading', { name: ptBR.staff.questions.keyOrder })).toBeVisible();
  const buttons = page.getByRole('region', { name: 'Respostas' }).getByRole('button');
  await expect(buttons).toHaveCount(2);
  await expect(buttons.nth(0)).toContainText(ptBR.staff.answers.note1Left);
  await expect(buttons.nth(1)).toContainText(ptBR.staff.answers.note1Right);
  await fits(page, info);
});

test('T3.6: a key chosen in silence can be changed before "Pronto"; the keyboard starts at its left end', async ({
  page,
  request,
}, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T3.6', 3, 3, '2.0');
  const questions = await rightAnswers(sessionId);
  const at = questions.findIndex(({ question }) => question.kind === 'find');
  for (const [i, { question, answer }] of questions.slice(0, at).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    await giveAnswer(page, question, answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  const { question, answer } = questions[at]!;
  if (question.kind !== 'find' || !('keys' in answer)) throw new Error('a find question');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const keyboard = answers.getByRole('group', { name: /Teclado/ });
  await expect(keyboard).toBeVisible();
  // the start does not depend on the answer
  expect(await keyboard.evaluate((box) => box.scrollLeft)).toBe(0);
  // one dot: the reference of register
  await expect(keyboard.locator('[data-middle-c]')).toHaveCount(1);
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  await expect(ready).toBeDisabled();
  const wrongKey = answer.keys[0] === 60 ? 62 : answer.keys[0]! - 1;
  await answers.locator(`button[data-midi="${wrongKey}"]`).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await answers.locator(`button[data-midi="${answer.keys[0]}"]`).click();
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('T3.7: the answers wait for the melody to the end; a sound that does not play is never a mistake', async ({
  page,
  request,
}, info) => {
  // the piano does not load: the melody cannot play
  await page.route('**/audio/piano/**', (route) => route.abort());
  const { sessionId } = await tryRound(page, request, info, 'T3.7', 1, 3, '2.0');
  const { question, answer } = (await rightAnswers(sessionId))[0]!;
  if (question.kind !== 'listen' || !('optionIndex' in answer)) throw new Error('a listen question');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  await expect(page.getByRole('alert')).toHaveText(ptBR.listen.soundFailed);
  for (const button of await answers.getByRole('button').all()) await expect(button).toBeDisabled();
  await expect(page.getByRole('status')).toHaveCount(0);
  await fits(page, info);

  // the piano comes back: "Ouvir" plays it to the end, and only then the answers open
  await page.unroute('**/audio/piano/**');
  await page.getByRole('button', { name: /Ouvir/ }).first().click();
  await expect(page.getByText(ptBR.listen.hearToTheEnd)).toBeVisible();
  await expect(answers.getByRole('button').first()).toBeDisabled();
  await expect(answers.getByRole('button').first()).toBeEnabled({ timeout: 15_000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
  await answers.getByRole('button').nth(answer.optionIndex).click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
});
