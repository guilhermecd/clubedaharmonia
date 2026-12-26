import { hasOptions, plannedTrailRound } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { tryRound } from './support/trial';

/**
 * Fase 9.1: an answer that takes long to be graded. The request is held on its way (no wait of
 * the test's own): the answer given stays marked, the band at the foot says it is being checked,
 * nothing covers the answers, and the feedback comes as soon as the API replies.
 */
test('a slow reply: the answer stays marked, "Conferindo sua resposta…" at the foot, then the feedback', async ({
  page,
  request,
}, info) => {
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/answers', async (route) => {
    await held;
    await route.continue();
  });
  // a round that starts with a question of 4 names (T3.4 also asks to put the note on the staff)
  const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) =>
    hasOptions(plannedTrailRound('T3.4', 1, s, 0, 0)[0]!.question),
  );
  const { sessionId } = await tryRound(page, request, info, 'T3.4', 1, seed);
  const { question, answer } = (await rightAnswers(sessionId))[0]!;
  await expect(page.getByRole('progressbar', { name: 'Pergunta 1 de 10' })).toBeVisible();
  await giveAnswer(page, question, answer);

  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  await expect(answers).toHaveAttribute('aria-busy', 'true');
  const checking = page.getByText(ptBR.round.checking);
  await expect(checking).toBeVisible();
  // never a grade before the API's: no feedback, the answer given marked as sent
  await expect(page.getByRole('status')).toHaveCount(0);
  const given = answers.locator('[data-state="pending"]');
  await expect(given).toHaveCount(1);
  // the band is under the answers, never over them, and nothing scrolls sideways
  const band = await page.locator('[data-send-status]').boundingBox();
  const buttons = await answers
    .getByRole('button')
    .evaluateAll((all) => all.map((b) => b.getBoundingClientRect().bottom));
  expect(Math.max(...buttons)).toBeLessThanOrEqual(band!.y + 0.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  release();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await expect(checking).toHaveCount(0);
  await expect(answers).not.toHaveAttribute('aria-busy', 'true');
});
