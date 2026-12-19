import { ptBR } from '@clube/i18n';
import { isBlackKey, keyboard, midiOf } from '@clube/theory';
import { expect, test } from '@playwright/test';
import type { TrailAnswer, TrailQuestion } from '@clube/games';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, nextWhite, playRound, tryRound } from './support/trial';

/** A wrong answer: the next option, or a white key that is not the right one. */
function wrongAnswer(question: TrailQuestion, answer: TrailAnswer): TrailAnswer {
  if ('optionIndex' in answer && 'options' in question) {
    return { optionIndex: (answer.optionIndex + 1) % question.options.length };
  }
  if ('keys' in answer && question.kind === 'find') {
    const [key] = answer.keys;
    // a group of black keys: any white key; a white key: its white neighbour
    return { keys: [isBlackKey(key!) ? midiOf(question.keyboard.first) : nextWhite(question.keyboard, key!)] };
  }
  throw new Error(`no wrong answer for ${question.kind}`);
}

/** T2 version 2.0, tried by a teacher before it is switched on (built part by part). */
const LEVELS = [
  ['T2.1', 1],
  ['T2.2', 1],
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
      await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
      await fits(page, info);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
  });
}

test('T2.1: the white key between two black keys of the group of 3, asked without names', async ({
  page,
  request,
}, info) => {
  // a seed whose round asks for a key inside the group of 3
  for (const seed of [3, 4, 5, 6, 7, 8]) {
    const { sessionId } = await tryRound(page, request, info, 'T2.1', 1, seed, '2.0');
    const questions = await rightAnswers(sessionId);
    const at = questions.findIndex(
      ({ question }) => question.kind === 'find' && question.prompt.type === 'inside' && question.prompt.size === 3,
    );
    if (at < 0) continue;
    // the questions before it, right
    for (const { question, answer } of questions.slice(0, at)) {
      await giveAnswer(page, question, answer);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
    const { question, answer } = questions[at]!;
    const prompt = question.kind === 'find' && question.prompt.type === 'inside' ? question.prompt : undefined;
    const gap = prompt && 'gap' in prompt ? prompt.gap : 1;
    await expect(page.getByText(`Toque a branca entre a ${gap}ª e a ${gap + 1}ª preta do grupo de 3`)).toBeVisible();
    await giveAnswer(page, question, answer);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await fits(page, info);
    return;
  }
  throw new Error('no seed asked for a key inside the group of 3');
});

test('T2.2: a black key where the Dó is asked is wrong, and the black keys have names too', async ({
  page,
  request,
}, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.2', 1, 3, '2.0');
  const questions = await rightAnswers(sessionId);
  const at = questions.findIndex(({ question }) => question.kind === 'find' && question.prompt.type === 'note');
  for (const { question, answer } of questions.slice(0, at)) {
    await giveAnswer(page, question, answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  const { question } = questions[at]!;
  if (question.kind !== 'find') throw new Error('a find question');
  const black = keyboard(question.keyboard.first, question.keyboard.whiteKeys).find((k) => k.color === 'black')!;
  await page
    .getByRole('region', { name: ptBR.round.answersRegion })
    .locator(`button[data-midi="${black.midi}"]`)
    .click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
  await expect(page.getByRole('status')).toContainText(ptBR.find.blackNatural);
  await fits(page, info);
});
