import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, playRound, tryRound } from './support/trial';

/** T1 version 2.0, the official version since phase 6, tried by a teacher. */
const LEVELS = [
  ['T1.1', 1],
  ['T1.2', 1],
  ['T1.2', 2],
  ['T1.2', 3],
  ['T1.2', 4],
  ['T1.2', 5],
  ['T1.3', 1],
  ['T1.3', 2],
  ['T1.3', 3],
  ['T1.3', 4],
  ['T1.4', 1],
  ['T1.4', 2],
  ['T1.4', 3],
  ['T1.5', 1],
  ['T1.5', 2],
  ['T1.5', 3],
  ['T1.6', 1],
  ['T1.6', 2],
  ['T1.6', 3],
  ['T1.7', 1],
  ['T1.7', 2],
  ['T1.7', 3],
] as const;

for (const [part, level] of LEVELS) {
  test(`v2.0 ${part} level ${level}: the whole round fits, to the result`, async ({ page, request }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, 3);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('status')).toContainText('10 de 10');
  });
}

test('v2.0 T1.1, every answer wrong: the feedback covers nothing and says the sheet line', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId } = await tryRound(page, request, info, 'T1.1', 1, 5);
  for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    if (!('optionIndex' in answer) || !('options' in question)) throw new Error('T1.1 answers with options');
    await giveAnswer(page, question, { optionIndex: (answer.optionIndex + 1) % question.options.length });
    const feedback = page.getByRole('status');
    await expect(feedback).toHaveAttribute('data-result', 'wrong');
    // never "barulho" nor "fino/grosso" in 2.0
    await expect(feedback).not.toContainText(/barulho|fino|grosso/i);
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
});

test('v2.0 T1.5 level 3: "Continuou igual" stays inside its button, with its ✓ or ✗', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId } = await tryRound(page, request, info, 'T1.5', 3, 3);
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const same = answers.getByRole('button', { name: new RegExp(ptBR.listen.answers.stayedSame) });
  for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    if (!(await same.count())) {
      await giveAnswer(page, question, answer);
    } else {
      await expect(same).toBeEnabled({ timeout: 10_000 });
      await same.click();
      await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
      await expect(page.getByRole('status')).toBeVisible();
      // the words and the ✓ or ✗ inside every answer still shown
      for (const button of await answers.getByRole('button').all()) {
        if (!(await button.isVisible())) continue;
        const { scroll, width } = await button.evaluate((b) => ({ scroll: b.scrollWidth, width: b.clientWidth }));
        expect(scroll, await button.innerText()).toBeLessThanOrEqual(width);
      }
      await fits(page, info);
    }
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
});

test('v2.0 T1.2: "Pronto" waits for a choice, and a choice can change before it', async ({ page, request }, info) => {
  // listening itself: in real time
  const { sessionId } = await tryRound(page, request, info, 'T1.2', 1, 3, { realTime: true });
  const { question, answer } = (await rightAnswers(sessionId))[0]!;
  if (question.kind !== 'listen' || !('optionIndex' in answer)) throw new Error('T1.2 asks by sound');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  await expect(ready).toBeDisabled();
  const options = answers.getByRole('button', { name: /^Som [12]$/ });
  // the answers open when both sounds have played to their end
  await expect(options.first()).toBeEnabled({ timeout: 10_000 });
  await options.nth(1 - answer.optionIndex).click();
  await expect(options.nth(1 - answer.optionIndex)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status')).toHaveCount(0);
  await options.nth(answer.optionIndex).click();
  await expect(options.nth(1 - answer.optionIndex)).not.toHaveAttribute('aria-pressed', 'true');
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
});

test('v2.0: with the sound off the round waits for it; turning it on plays the sounds', async ({
  page,
  request,
}, info) => {
  await tryRound(page, request, info, 'T1.2', 1, 3, { realTime: true });
  // the sound turned off on this device
  await page.evaluate(() => {
    const { user } = JSON.parse(localStorage.getItem('clube.session')!) as { user: { id: string } };
    localStorage.setItem('clube.settings', JSON.stringify({ theme: 'auto', soundOn: false }));
    localStorage.setItem('clube.settingsPending', JSON.stringify({ [user.id]: { soundOn: false } }));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: ptBR.settings.sound.needed })).toBeVisible();
  await page.getByRole('button', { name: ptBR.settings.sound.turnOn }).click();
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  await expect(answers.getByRole('button', { name: /^Som [12]$/ }).first()).toBeEnabled({ timeout: 10_000 });
});
