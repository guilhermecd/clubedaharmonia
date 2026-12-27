import { ptBR } from '@clube/i18n';
import { isBlackKey, keyboard, midiOf } from '@clube/theory';
import { expect, test } from '@playwright/test';
import type { TrailAnswer, TrailQuestion } from '@clube/games';
import { giveAnswer, rightAnswers } from './support/answers';
import { fits, nextWhite, playRound, tryRound } from './support/trial';

/** A wrong answer: the next option, or a white key that is not the right one. */
function wrongAnswer(question: TrailQuestion, answer: TrailAnswer): TrailAnswer {
  if ('names' in answer && question.kind === 'sequence' && 'heard' in question) {
    // A4: the given first name, then in every place another name (3 names away)
    const names = 'CDEFGAB';
    return { names: answer.names.map((n, i) => (i === 0 ? n : (names[(names.indexOf(n) + 3) % 7] as typeof n))) };
  }
  if ('names' in answer && question.kind === 'sequence') {
    // the given first name, then the others turned by one: no place after it right
    const [given, ...rest] = answer.names;
    return { names: [given!, ...rest.slice(1), rest[0]!] };
  }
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

/** T2 version 2.0, the official version since phase 6, tried by a teacher. */
const LEVELS = [
  ['T2.1', 1],
  ['T2.2', 1],
  ['T2.3', 1],
  ['T2.3', 2],
  ['T2.3', 3],
  ['T2.4', 1],
  ['T2.4', 2],
  ['T2.4', 3],
  ['T2.5', 1],
  ['T2.5', 2],
  ['T2.5', 3],
  ['T2.6', 1],
  ['T2.6', 2],
  ['T2.7', 1],
  ['T2.7', 2],
  ['T2.7', 3],
  ['T2.8', 1],
  ['T2.8', 2],
] as const;

for (const [part, level] of LEVELS) {
  for (const seed of [3, 8]) {
    test(`v2.0 ${part} level ${level}, seed ${seed}: the whole round fits, to the result`, async ({
      page,
      request,
    }, info) => {
      test.slow();
      const { sessionId } = await tryRound(page, request, info, part, level, seed);
      await playRound(page, info, sessionId);
      await expect(page.getByRole('status')).toContainText('10 de 10');
    });
  }

  test(`v2.0 ${part} level ${level}, every answer wrong: the feedback covers nothing`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, 5);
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
    const { sessionId } = await tryRound(page, request, info, 'T2.1', 1, seed);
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
  const { sessionId } = await tryRound(page, request, info, 'T2.2', 1, 3);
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

/** Opens a round of the 2.0 and answers it right up to its first question that `wanted` picks. */
async function upTo(
  page: Parameters<typeof giveAnswer>[0],
  sessionId: string,
  wanted: (q: TrailQuestion) => boolean,
): Promise<{ question: TrailQuestion; answer: TrailAnswer } | undefined> {
  const questions = await rightAnswers(sessionId);
  const at = questions.findIndex(({ question }) => wanted(question));
  if (at < 0) return undefined;
  for (const { question, answer } of questions.slice(0, at)) {
    await giveAnswer(page, question, answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  return questions[at];
}

test('T2.1: the bigger area of each group, above the keys, taps the group near its edges', async ({
  page,
  request,
}, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.1', 1, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'find' && q.prompt.type === 'group');
  if (!found || found.question.kind !== 'find') throw new Error('a round of T2.1 asks for a group');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const areas = answers.getByRole('button', { name: /^Grupo de pretas \d$/ });
  // one area above each whole group: the 2 of the stretch, none telling which is right
  await expect(areas).toHaveCount(2);
  const right = found.question.targets[0]!;
  const area = answers.locator(`[data-group-area="${right}"]`);
  const box = (await area.boundingBox())!;
  // the areas never cover a white key: they end where the keyboard starts
  for (const key of await answers.locator('button[data-midi]').all()) {
    const k = (await key.boundingBox())!;
    expect(k.y).toBeGreaterThanOrEqual(box.y + box.height - 1);
  }
  // a tap 3 px inside its right edge is the group
  await page.mouse.click(box.x + box.width - 3, box.y + box.height / 2);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  // after the answer the whole group is marked, and the areas no longer take a tap
  for (const midi of found.question.targets) {
    await expect(answers.locator(`button[data-midi="${midi}"]`)).toHaveAttribute('data-mark', 'correct');
  }
  for (const a of await areas.all()) await expect(a).toBeDisabled();
  await fits(page, info);
});

test('T2.1: a tap just below the area, on a white key, is that white key', async ({ page, request }, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.1', 1, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'find' && q.prompt.type === 'group');
  if (!found || found.question.kind !== 'find') throw new Error('a round of T2.1 asks for a group');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const first = found.question.targets[0]!;
  const box = (await answers.locator(`[data-group-area="${first}"]`).boundingBox())!;
  // 3 px inside the left edge of the area, but below it: the white key under the edge of the group
  const white = (await answers.locator(`button[data-midi="${first - 1}"]`).boundingBox())!;
  await page.mouse.click(box.x + 3, white.y + white.height - 10);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
  await fits(page, info);
});

test('T2.3: "Toque o …" with no names on the keys; T2.4 N1 with 3 and 4 options', async ({ page, request }, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.3', 1, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'find' && q.prompt.type === 'note');
  if (!found) throw new Error('a round of T2.3 asks for a note');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  // no name written on any key while the question is open
  for (const name of ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si']) {
    await expect(answers.getByText(name, { exact: true })).toHaveCount(0);
  }
  await giveAnswer(page, found.question, found.answer);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');

  for (const [level, count] of [
    [1, 3],
    [2, 4],
  ] as const) {
    const round = await tryRound(page, request, info, 'T2.4', level, 3);
    const n1 = await upTo(page, round.sessionId, (q) => q.kind === 'name');
    if (!n1) throw new Error('a round of T2.4 names a key');
    await expect(answers.getByRole('button')).toHaveCount(count);
  }
});

/** Names in Dó-Ré-Mi, as the screen shows them. */
const SOLFEGE: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
const letterName = (letter: string) => SOLFEGE[letter]!;

test('T2.5 V5: nothing before "Pronto"; a montage half right is ~, the given name kept apart', async ({
  page,
  request,
}, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.5', 3, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'sequence');
  if (!found || found.question.kind !== 'sequence' || !('names' in found.answer)) throw new Error('a montage');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const names = [...found.answer.names];
  // no keyboard and no staff before the answer
  await expect(page.locator('button[data-midi], [data-midi]')).toHaveCount(0);
  await expect(page.getByText(`1ª casa: ${letterName(names[0]!)}, já no lugar`)).toBeAttached();
  // the last two swapped: right up to there
  [names[names.length - 2], names[names.length - 1]] = [names.at(-1)!, names.at(-2)!];
  await giveAnswer(page, found.question, { names });
  const places = names.length - 1;
  await expect(page.getByRole('status')).toHaveAttribute('data-result', places > 2 ? 'partial' : 'wrong');
  // after it, the run on a keyboard with names
  await expect(page.getByRole('img', { name: ptBR.names.runKeys })).toBeVisible();
  await expect(answers.getByRole('button', { name: ptBR.sequence.ready })).toHaveCount(0);
  await fits(page, info);
});

test('360 px with keys of 44 px: lit keys whole, the drag said, and dragging never answers', async ({
  page,
  request,
}, info) => {
  test.skip(info.project.name !== 'phone-360', 'the narrow phone only');
  test.slow();
  for (const [part, level] of [
    ['T2.3', 2],
    ['T2.4', 3],
  ] as const) {
    const { sessionId } = await tryRound(page, request, info, part, level, 3);
    for (const { question, answer } of await rightAnswers(sessionId)) {
      const scroller = page
        .locator('[role=img], [role=group]')
        .filter({ has: page.locator('[data-midi]') })
        .first();
      const box = (await scroller.boundingBox())!;
      const lit =
        question.kind === 'keyChoice'
          ? question.keyboard.lit
          : question.kind === 'name' && question.stimulus.type === 'key'
            ? question.stimulus.keyboard.lit
            : [];
      // L3/N3 (2 keys), N1/N2 (1 key): each lit key whole on the screen
      for (const midi of lit) {
        const key = (await page.locator(`[data-midi="${midi}"]`).first().boundingBox())!;
        expect(key.x, `${part} ${question.kind}`).toBeGreaterThanOrEqual(box.x - 1);
        expect(key.x + key.width, `${part} ${question.kind}`).toBeLessThanOrEqual(box.x + box.width + 1);
      }
      if (question.kind === 'find') {
        // upright, the phone is told to turn (or drag), and moving the keys answers nothing
        await expect(page.getByText(ptBR.keyboard.turn)).toBeVisible();
        await scroller.evaluate((el) => {
          el.scrollLeft = el.scrollWidth;
        });
        await scroller.evaluate((el) => {
          el.scrollLeft = 0;
        });
        await expect(page.getByRole('status')).toHaveCount(0);
        // the right key can be reached: at least half of it in view
        const target = (await page.locator(`[data-midi="${question.targets[0]}"]`).first().boundingBox())!;
        const seen = Math.min(target.x + target.width, box.x + box.width) - Math.max(target.x, box.x);
        expect(seen).toBeGreaterThanOrEqual(target.width / 2);
      }
      await giveAnswer(page, question, answer);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
  }
});

test('T2.6 R3: select, unselect and drag keep the marks; never empty; nothing says how many; ~ and ✗', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId } = await tryRound(page, request, info, 'T2.6', 2, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'find' && Boolean(q.multiSelect));
  if (!found || found.question.kind !== 'find') throw new Error('a selection');
  const q = found.question;
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  const key = (midi: number) => answers.locator(`button[data-midi="${midi}"]`);
  // nothing on the screen says how many (2 or 3)
  await expect(page.getByRole('heading', { level: 1 })).not.toContainText(/\d/);
  await expect(page.getByText(ptBR.find.hintSelect)).toBeVisible();
  await expect(ready).toBeDisabled();
  const [first, ...rest] = q.targets;
  // select, unselect, select again: the key stays marked after the keyboard is dragged both ways
  await key(first!).click();
  await expect(key(first!)).toHaveAttribute('aria-pressed', 'true');
  await key(first!).click();
  await expect(key(first!)).not.toHaveAttribute('aria-pressed', 'true');
  await expect(ready).toBeDisabled();
  await key(first!).click();
  const scroller = page
    .locator('[role=group]')
    .filter({ has: page.locator(`[data-midi="${first}"]`) })
    .first();
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await scroller.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await expect(key(first!)).toHaveAttribute('aria-pressed', 'true');
  // more taps never send it by themselves
  await expect(page.getByRole('status')).toHaveCount(0);
  await ready.click();
  // only some of them, none wrong: ~
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'partial');
  await expect(page.getByRole('status')).toContainText(ptBR.find.selectPartialLine);
  for (const k of rest) await expect(key(k)).toHaveAttribute('data-mark', 'missed');
  await fits(page, info);
  await page.getByRole('button', { name: ptBR.round.continue }).click();

  // the next selection: all the right ones and a wrong one is ✗
  const questions = await rightAnswers(sessionId);
  const at = questions.findIndex(
    ({ question }, i) => i > q.index && question.kind === 'find' && Boolean(question.multiSelect),
  );
  if (at < 0) return;
  for (const { question, answer } of questions.slice(q.index + 1, at)) {
    await giveAnswer(page, question, answer);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  const next = questions[at]!.question;
  if (next.kind !== 'find') return;
  for (const k of next.targets) await key(k).click();
  await key(nextWhite(next.keyboard, next.targets[0]!)).click();
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
  await expect(page.getByRole('status')).toContainText('alguma tecla marcada tinha outro nome');
  await fits(page, info);
});

test('T2.6, 15 keys: upright, turn and an arrow where keys are hidden; lying down, every key and the feedback in sight', async ({
  page,
  request,
}, info) => {
  test.skip(info.project.name === 'desktop', 'phones only');
  const { sessionId } = await tryRound(page, request, info, 'T2.6', 1, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'find' && q.keyboard.whiteKeys === 15);
  if (!found) throw new Error('a question with 15 keys');
  const scroller = page
    .locator('[role=group]')
    .filter({ has: page.locator('[data-midi]') })
    .first();
  // upright: the keys scroll, the line says to turn, an arrow over each end with hidden keys
  await expect(page.getByText(ptBR.keyboard.turn)).toBeVisible();
  await scroller.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await expect(page.locator('[data-edge="left"]')).toHaveCount(0);
  await expect(page.locator('[data-edge="right"]')).toHaveCount(1);
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await expect(page.locator('[data-edge="left"]')).toHaveCount(1);
  await expect(page.locator('[data-edge="right"]')).toHaveCount(0);
  // the arrows let taps through to the key under them
  await expect(page.locator('[data-edge="left"]')).toHaveCSS('pointer-events', 'none');

  // lying down, with the bars of Safari: the phone layout, every key whole and nothing to drag
  const upright = page.viewportSize()!;
  await page.setViewportSize({ width: upright.height, height: upright.width === 360 ? 300 : 340 });
  await expect(page.getByText(ptBR.keyboard.turn)).toHaveCount(0);
  await expect(page.getByText(ptBR.keyboard.drag)).toHaveCount(0);
  await expect(page.locator('[data-edge]')).toHaveCount(0);
  const view = page.viewportSize()!;
  const keys = page.locator('[role=group] [data-midi]');
  for (const key of await keys.all()) {
    const box = (await key.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
    expect(box.y + box.height).toBeLessThanOrEqual(view.height);
  }
  await giveAnswer(page, found.question, found.answer);
  // the feedback in one row: the right key still in sight above it, and "Continuar" on the screen
  const feedback = (await page.getByRole('status').boundingBox())!;
  const right = found.question.kind === 'find' ? found.question.targets[0]! : 0;
  const key = (await page.locator(`[data-midi="${right}"]`).first().boundingBox())!;
  expect(key.y + key.height / 2).toBeLessThan(feedback.y);
  await expect(page.getByRole('button', { name: ptBR.round.continue })).toBeInViewport();
});

test('T2.6 R1: a farther key with the name is not the next one', async ({ page, request }, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.6', 1, 3);
  const found = await upTo(page, sessionId, (q) => {
    if (q.kind !== 'find' || q.prompt.type !== 'octave') return false;
    // a key with the name farther than the next one, the way asked
    const ref = q.keyboard.lit[0]!;
    const up = q.prompt.direction === 'up';
    return keyboard(q.keyboard.first, 15).some(
      (k) => k.color === 'white' && (k.midi - ref) % 12 === 0 && (up ? k.midi - ref > 12 : ref - k.midi > 12),
    );
  });
  const q = found?.question;
  if (q?.kind !== 'find' || q.prompt.type !== 'octave') throw new Error('R1 farther');
  const ref = q.keyboard.lit[0]!;
  const farther = ref + (q.prompt.direction === 'up' ? 24 : -24);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('próximo');
  await page.getByRole('region', { name: ptBR.round.answersRegion }).locator(`button[data-midi="${farther}"]`).click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'wrong');
  await expect(page.getByRole('status')).toContainText('mas não é o próximo');
  await fits(page, info);
});

test('T2.7: the answers wait for the melody to the end; a sound that does not play is never a mistake', async ({
  page,
  request,
}, info) => {
  // the piano does not load: the melody cannot play
  await page.route('**/audio/piano/**', (route) => route.abort());
  const { sessionId } = await tryRound(page, request, info, 'T2.7', 1, 3, { realTime: true });
  const { question, answer } = (await rightAnswers(sessionId))[0]!;
  if (question.kind !== 'listen' || !('optionIndex' in answer)) throw new Error('a listen question');
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`Começa no ${SOLFEGE[question.startLetter!]}`);
  await expect(page.getByRole('alert')).toHaveText(ptBR.listen.soundFailed);
  for (const button of await answers.getByRole('button').all()) await expect(button).toBeDisabled();
  await expect(page.getByRole('status')).toHaveCount(0);
  await fits(page, info);
  await page.unroute('**/audio/piano/**');
  await page.getByRole('button', { name: /Ouvir/ }).first().click();
  await expect(answers.getByRole('button').first()).toBeEnabled({ timeout: 15_000 });
  await answers.getByRole('button').nth(answer.optionIndex).click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  // after the answer, the melody on a keyboard with the names
  await expect(page.getByRole('img', { name: ptBR.listen.heardKeys })).toBeVisible();
  await fits(page, info);
});

test('T2.7 A5: only the numbered keys answer, in silence, with "Pronto"; the right key after it', async ({
  page,
  request,
}, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.7', 3, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'listen' && q.prompt === 'lastKey');
  const q = found?.question;
  if (q?.kind !== 'listen' || !q.keyboard || !found || !('optionIndex' in found.answer)) throw new Error('an A5');
  const right = found.answer.optionIndex;
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  const ready = answers.getByRole('button', { name: ptBR.sequence.ready });
  const keys = q.options.map((o) => (o.kind === 'key' ? o.value : 0));
  await expect(ready).toBeDisabled();
  // a key without a number answers nothing
  const other = whitesIn(q.keyboard).find((k) => !keys.includes(k))!;
  await page.locator(`button[data-midi="${other}"]`).click();
  await expect(page.locator(`button[data-midi="${other}"]`)).not.toHaveAttribute('aria-pressed', 'true');
  await expect(ready).toBeDisabled();
  // another numbered key, then the right one: the choice can change before "Pronto"
  const wrong = keys.find((_, i) => i !== right)!;
  await page.locator(`button[data-midi="${wrong}"]`).click();
  await page.locator(`button[data-midi="${keys[right]}"]`).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await ready.click();
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await fits(page, info);
});

test('T2.7 A3: the names with the hidden one, filled in after the answer', async ({ page, request }, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.7', 2, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'listen' && q.prompt === 'missingName');
  const q = found?.question;
  if (q?.kind !== 'listen' || !q.gapNames || !found || !('optionIndex' in found.answer)) throw new Error('an A3');
  await expect(page.getByText('___')).toBeVisible();
  await giveAnswer(page, q, found.answer);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await expect(page.getByText('___')).toHaveCount(0);
  await fits(page, info);
});

test('T2.7 A4: the bank of names reused; ~ with some places right', async ({ page, request }, info) => {
  const { sessionId } = await tryRound(page, request, info, 'T2.7', 3, 3);
  const found = await upTo(page, sessionId, (q) => q.kind === 'sequence');
  const q = found?.question;
  if (q?.kind !== 'sequence' || !('heard' in q) || !found || !('names' in found.answer)) throw new Error('an A4');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`Começa no ${SOLFEGE[q.given]}`);
  // the 2nd place right, then the given name again in the others: a name can repeat
  const names = found.answer.names;
  const sent = names.map((n, i) => (i <= 1 ? n : names[0]!));
  await giveAnswer(page, q, { names: sent });
  const allRight = sent.every((n, i) => n === names[i]);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', allRight ? 'correct' : 'partial');
  await expect(page.getByRole('img', { name: ptBR.listen.heardKeys })).toBeVisible();
  await fits(page, info);
});

/** The white keys of a keyboard, left to right. */
function whitesIn(view: { first: Parameters<typeof keyboard>[0]; whiteKeys: number }): number[] {
  return keyboard(view.first, view.whiteKeys)
    .filter((k) => k.color === 'white')
    .map((k) => k.midi);
}
