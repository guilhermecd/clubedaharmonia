import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';

/** T3 version 2.0, tried by a teacher before it is switched on (built part by part). */
const LEVELS = [
  ['T3.1', 1],
  ['T3.1', 2],
  ['T3.2', 1],
  ['T3.2', 2],
  ['T3.3', 1],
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
      if (!('optionIndex' in answer) || !('options' in question)) throw new Error('T3.1–T3.3 have options only');
      await giveAnswer(page, question, { optionIndex: (answer.optionIndex + 1) % question.options.length });
      await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
      // a staff without a clef has no sound to hear again
      const listen = page.getByRole('status').getByRole('button', { name: ptBR.round.listenNote });
      await expect(listen).toHaveCount(part === 'T3.1' ? 0 : 1);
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
