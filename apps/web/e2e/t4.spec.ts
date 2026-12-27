import { ptBR } from '@clube/i18n';
import { type TrailQuestion, drawTrailRound } from '@clube/games';
import { diatonicShift, midiOf } from '@clube/theory';
import { type Page, expect, test } from '@playwright/test';
import { giveAnswer, query, rightAnswers } from './support/answers';
import { E2E_API_URL } from '../playwright.config';
import { fits, nextWhite, playRound, tryPart, tryRound, uniqueTag } from './support/trial';

/** The clock of the sounds for what comes next (`src/audio/sound-clock.ts`): 1 is real time. */
const setSoundTime = (page: Page, scale: number) =>
  page.evaluate((s) => ((window as { __clubeSoundTime?: number }).__clubeSoundTime = s), scale);

test('Ache o erro: find the wrong card, miss it, and go on', async ({ page, request }, info) => {
  const questions = await tryPart(page, request, info, 'T4.4');
  const feedback = page.getByRole('status');
  let seen = 0;
  for (const [i, question] of questions.entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    const buttons = page.getByRole('region', { name: 'Respostas' }).getByRole('button');
    if (question.kind === 'spot') {
      const wrongCard = question.options.findIndex((card) => card.letter !== card.note.note.letter);
      const right = seen++ === 0;
      await expect(page.getByRole('heading', { name: ptBR.staff.spot.question })).toBeVisible();
      await expect(buttons).toHaveCount(4);
      await fits(page, info);
      // the cards sound in real time here (4 × 0,5 s): with the test clock (0,05) the notes step back
      // for a tenth of a second, too short to be seen on a busy machine
      if (right) await setSoundTime(page, 1);
      await buttons.nth(right ? wrongCard : (wrongCard + 1) % 4).click();
      // while a card sounds, the notes of the others step back
      if (right) {
        // the first sound of the page loads the piano before it plays: on a busy machine, longer than 5 s
        await expect(page.locator('main .vf-stavenote[opacity]')).toHaveCount(3, { timeout: 20_000 });
        await setSoundTime(page, 0.05);
      }
      await expect(feedback).toHaveAttribute('data-result', right ? 'correct' : 'wrong');
      await expect(feedback).toContainText(right ? 'Aqui está escrito' : ptBR.staff.spot.wrong);
      await expect(buttons.nth(wrongCard)).toHaveAttribute('data-state', 'correct');
      await fits(page, info);
    } else {
      await buttons.first().click();
    }
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  expect(seen).toBeGreaterThanOrEqual(2);
  // the round reached its end
  await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
});

test('Pares: link the 3 pairs, then miss a board, and go on', async ({ page, request }, info) => {
  const questions = await tryPart(page, request, info, 'T4.5');
  const feedback = page.getByRole('status');
  let seen = 0;
  for (const [i, question] of questions.entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    const answers = page.getByRole('region', { name: 'Respostas' });
    if (question.kind === 'pairs') {
      const { cards: pairCards, names } = question;
      const right = seen++ === 0;
      const cards = answers.locator('[data-look]');
      const ready = page.getByRole('button', { name: ptBR.staff.pairs.ready });
      const matches = pairCards.map((card) => names.indexOf(card.note.note.letter));
      const pairs = right ? matches : [matches[1]!, matches[2]!, matches[0]!];
      for (const [card, name] of pairs.entries()) {
        await expect(ready).toBeDisabled();
        await cards.nth(card).click();
        await cards.nth(3 + name).click();
      }
      await fits(page, info);
      await ready.click();
      await expect(feedback).toHaveAttribute('data-result', right ? 'correct' : 'wrong');
      await expect(answers.locator('[data-look=correct]')).toHaveCount(right ? 6 : 0);
      await fits(page, info);
    } else {
      await answers.getByRole('button').first().click();
    }
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  expect(seen).toBeGreaterThanOrEqual(2);
  await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
});

test('Ponha na pauta: every question fits the screen, and the note is sent with "Pronto"', async ({
  page,
  request,
}, info) => {
  const questions = await tryPart(page, request, info, 'T4.6', 2);
  for (const [i, question] of questions.entries()) {
    if (question.kind !== 'place') throw new Error(`T4.6 level 2 sends no ${question.kind}`);
    const { start, minStep, maxStep } = question;
    // at the end of the staff, the arrow that goes on is off
    const up = start === minStep || (i % 2 === 1 && start !== maxStep);
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    const ready = page.getByRole('button', { name: ptBR.staff.write.ready });
    await expect(ready).toBeDisabled();
    await fits(page, info);
    if (info.project.name === 'desktop') {
      await page.keyboard.press(up ? 'ArrowUp' : 'ArrowDown');
      await expect(ready).toBeEnabled();
      await page.keyboard.press('Enter');
    } else {
      const arrow = page.getByRole('button', { name: up ? ptBR.staff.write.up : ptBR.staff.write.down });
      const box = (await arrow.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(56);
      await arrow.click();
      await ready.click();
    }
    await expect(page.getByRole('status')).toHaveAttribute('data-result', /correct|partial|wrong/);
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
});

test('Pares, level 2: links the same note on the two clefs, and answers the other questions', async ({
  page,
  request,
}, info) => {
  const questions = await tryPart(page, request, info, 'T4.5', 2);
  const seen = new Set<string>();
  for (const question of questions) {
    seen.add(question.kind);
    if (question.kind === 'pairs') {
      const cards = page.locator('button[data-look]');
      const partners = question.partners!;
      for (const [i, { note }] of question.cards.entries()) {
        await cards.nth(i).click();
        await cards.nth(3 + partners.findIndex((p) => p.note.note.letter === note.note.letter)).click();
      }
      await page.getByRole('button', { name: ptBR.staff.pairs.ready }).click();
      await expect(page.getByRole('status')).toContainText(ptBR.staff.pairs.rightLine);
    } else {
      await fits(page, info);
      await page.locator('button[data-state=idle]').first().click();
    }
    await expect(page.getByRole('status')).toHaveAttribute('data-result', /correct|wrong/);
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  expect([...seen].sort()).toEqual(['pairs', 'sameNote', 'staffText']);
});

for (const level of [1, 2]) {
  test(`Leia e toque, level ${level}: the sequence and the keyboard fit, before and after the answer`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, 'T4.7', level);
    const feedback = page.getByRole('status');
    let sequences = 0;
    for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
      await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
      await fits(page, info);
      if (question.kind === 'find') {
        // level 1: Fá2–Fá3, 8 keys, never dragged, the map instead of the Dó central; level 2: 15 keys
        const { whiteKeys } = question.keyboard;
        expect(whiteKeys).toBe(level === 1 ? 8 : 15);
        const keyboard = page.getByRole('group', { name: `Teclado com ${whiteKeys} teclas brancas` });
        const hasMiddleC = Array.from({ length: whiteKeys }, (_, k) =>
          midiOf(diatonicShift(question.keyboard.first, k)),
        ).includes(60);
        await expect(keyboard.locator('[data-middle-c]')).toHaveCount(hasMiddleC ? 1 : 0);
        if (level === 1) {
          expect(await keyboard.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(1);
        }
      }
      if (question.kind === 'sequence' && 'names' in answer) {
        // the first one in order; the others one place over (never all in place)
        const right = sequences++ === 0;
        await giveAnswer(page, question, right ? answer : { names: [...answer.names.slice(1), answer.names[0]!] });
        await expect(feedback).toHaveAttribute('data-result', right ? 'correct' : /partial|wrong/);
        await expect(page.locator('[data-result=correct], [data-result=wrong]').first()).toBeVisible();
      } else {
        await giveAnswer(page, question, answer);
        await expect(feedback).toHaveAttribute('data-result', 'correct');
      }
      await fits(page, info);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
    expect(sequences).toBeGreaterThanOrEqual(1);
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

/**
 * The failure of the CI (18/12/2026): Si5 on the treble clef, answered wrong, on 360 px. The title
 * takes 2 lines, the staff shows the asked and the tapped note, each with a ledger line, and the
 * explanation takes 3 lines: the feedback covered the keys. The seed is searched in the draw of
 * the 2.0 (level 2 reads the treble clef up to Dó6).
 */
test('Leia e toque, level 2: Si5 answered wrong leaves the whole keyboard above the feedback', async ({
  page,
  request,
}, info) => {
  test.slow();
  const isSi5 = (q: TrailQuestion) =>
    q.kind === 'find' &&
    q.prompt.type === 'staff' &&
    q.prompt.clefSign !== 'bass' &&
    q.prompt.note.note.letter === 'B' &&
    q.prompt.note.octave === 5;
  const seed = Array.from({ length: 2000 }, (_, s) => s + 1).find((s) => drawTrailRound('T4.7', 2, s).some(isSi5));
  expect(seed, 'a seed of level 2 with Si5 on the treble clef').toBeDefined();
  const { sessionId } = await tryRound(page, request, info, 'T4.7', 2, seed);
  const feedback = page.getByRole('status');
  for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    if (question.kind === 'find' && isSi5(question)) {
      // Si5, wrong: the lowest key, far from it
      await fits(page, info);
      await giveAnswer(page, question, { keys: [midiOf(question.keyboard.first)] });
      await expect(feedback).toHaveAttribute('data-result', 'wrong');
      await fits(page, info);
      return;
    }
    await giveAnswer(page, question, answer);
    await expect(feedback).toHaveAttribute('data-result', 'correct');
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  throw new Error('the round of this seed has no Si5');
});

// version 2.0: the new questions (VIZ, REL, SUP, SEQ-N) fit too
for (const [part, level] of [
  ['T4.1', 1],
  ['T4.2', 1],
  ['T4.2', 2],
  ['T4.3', 1],
  ['T4.4', 1],
  ['T4.5', 1],
  ['T4.5', 2],
  ['T4.6', 1],
  ['T4.6', 2],
  ['T4.7', 1],
  ['T4.7', 2],
  ['T4.8', 1],
  ['T4.9', 1],
  ['T4.9', 2],
] as const) {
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
}

// answered wrong: the longer feedback of a mistake must not cover any answer either
for (const [part, level] of [
  ['T4.1', 1],
  ['T4.2', 2],
  ['T4.3', 1],
  ['T4.4', 1],
  ['T4.5', 1],
  ['T4.5', 2],
  ['T4.6', 1],
  ['T4.6', 2],
  ['T4.7', 1],
  ['T4.7', 2],
  ['T4.8', 1],
  ['T4.9', 1],
  ['T4.9', 2],
] as const) {
  test(`v2.0 ${part} level ${level}, every answer wrong: the feedback covers nothing`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part, level, 5);
    for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
      await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
      const wrong =
        'optionIndex' in answer && 'options' in question
          ? { optionIndex: (answer.optionIndex + 1) % question.options.length }
          : 'names' in answer && question.kind === 'sequence'
            ? // the same cards one place over: never all in place (a melody never repeats one note only)
              { names: [...answer.names.slice(1), answer.names[0]!] }
            : 'pairs' in answer
              ? // every link one over: none right
                { pairs: [...answer.pairs.slice(1), answer.pairs[0]!] }
              : 'step' in answer && question.kind === 'place'
                ? { step: answer.step + 1 <= question.maxStep ? answer.step + 1 : answer.step - 1 }
                : 'keys' in answer && (question.kind === 'find' || question.kind === 'keySequence')
                  ? // the white key next to each: another name
                    { keys: answer.keys.map((key) => nextWhite(question.keyboard, key)) }
                  : answer;
      await giveAnswer(page, question, wrong);
      await expect(page.getByRole('status')).toHaveAttribute('data-result', /wrong|partial/);
      await fits(page, info);
      await page.getByRole('button', { name: ptBR.round.continue }).click();
    }
  });
}

for (const part of ['T4.1', 'T4.2', 'T4.3', 'T4.4']) {
  test(`Relâmpago ${part}: the whole round fits, to the result`, async ({ page, request }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, part);
    await playRound(page, info, sessionId);
    await expect(page.getByRole('status')).toContainText('10 de 10');
  });
}

for (const level of [1, 2]) {
  test(`Revisão, level ${level}: the whole round, with 3 games or more, to the result`, async ({
    page,
    request,
  }, info) => {
    test.slow();
    const { sessionId } = await tryRound(page, request, info, 'T4.9', level);
    const games = await playRound(page, info, sessionId);
    expect(games.size).toBeGreaterThanOrEqual(3);
    await expect(page.getByRole('status')).toContainText('10 de 10');
    await expect(page.getByRole('button', { name: ptBR.trial.backToClass })).toBeVisible();
  });
}

test('Leia e toque, level 2: says which way the Dó central is, until it is on the screen', async ({
  page,
  request,
}, info) => {
  test.slow();
  const { sessionId } = await tryRound(page, request, info, 'T4.7', 2);
  const seen = new Set<string>();
  for (const [i, { question, answer }] of (await rightAnswers(sessionId)).entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    if (question.kind === 'find') {
      const keyboard = page.getByRole('group', { name: 'Teclado com 15 teclas brancas' });
      const dot = keyboard.locator('[data-middle-c]');
      const dotLine = page.getByText(ptBR.keyboard.soundsMiddleC);
      const onScreen = async () => {
        const [box, at] = [(await keyboard.boundingBox())!, (await dot.boundingBox())!];
        return at.x >= box.x - 1 && at.x + at.width <= box.x + box.width + 1;
      };
      if (await onScreen()) {
        seen.add('inView');
        await expect(dotLine).toBeVisible();
      } else {
        // the Dó central past the right end of the keyboard, or past the left end
        const right = (await dot.boundingBox())!.x > (await keyboard.boundingBox())!.x;
        seen.add(right ? 'right' : 'left');
        const line = page.getByText(right ? ptBR.keyboard.middleCOnTheRight : ptBR.keyboard.middleCOnTheLeft);
        await expect(line).toBeVisible();
        await expect(dotLine).toHaveCount(0);
        await expect(page.getByText(ptBR.keyboard.drag)).toBeHidden();
        await fits(page, info);
        const before = (await keyboard.boundingBox())!.y;
        // dragged toward it (2.0: the Dó central may be in the middle of the 15 keys, not at an end)
        await dot.evaluate((mark) => mark.scrollIntoView({ inline: 'center', block: 'nearest' }));
        await expect(dotLine).toBeVisible();
        await expect(line).toHaveCount(0);
        // the keys do not move under the finger
        expect((await keyboard.boundingBox())!.y).toBe(before);
      }
      await fits(page, info);
    }
    await giveAnswer(page, question, answer);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  // on a computer the 15 keys fit: the Dó central is always there
  if (info.project.name === 'desktop') expect([...seen]).toEqual(['inView']);
  else expect(seen.size).toBeGreaterThan(0);
});

test('Revisão: the 3rd good round of level 2 finishes the T4, and the T5 opens', async ({ page, request }, info) => {
  test.slow();
  const api = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
    return response.json();
  };
  const teacher = await api('/auth/teachers/register', {
    name: 'Bia',
    email: `t4-done-${uniqueTag(info)}@test.local`,
    password: 'uma senha longa',
  });
  const school = await api('/schools', { name: 'Escola' }, teacher.accessToken);
  const classroom = await api('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher.accessToken);
  const student = await api('/auth/students/join', { inviteCode: classroom.inviteCode, nickname: 'Lia', pin: '1234' });
  // T4.1 to T4.8 done, and the review at level 2 with 2 good rounds
  await query(
    `insert into stage_progress (id, student_id, classrooms_id, stage, substage, level, good_rounds, completed_at, updated_at)
     select gen_random_uuid(), $1, $2, 'T4', 'T4.' || n, case n when 9 then 2 else 1 end, 2,
       case n when 9 then null else now() end, now()
     from generate_series(1, 9) n`,
    [student.user.id, classroom.id],
  );
  await page.addInitScript((session) => {
    localStorage.setItem('clube.session', session);
    localStorage.setItem('clube.volumeChecked', '1');
  }, JSON.stringify(student));
  const opened = page.waitForResponse((r) => r.url().endsWith('/trail/rounds') && r.request().method() === 'POST');
  await page.goto('/student/trail/part/T4.9/play');
  const { sessionId, level } = (await (await opened).json()) as { sessionId: string; level: number };
  expect(level).toBe(2);
  await playRound(page, info, sessionId);
  await expect(page.getByRole('heading', { name: 'Etapa concluída!' })).toBeVisible();
  await expect(page.getByText('T4 · Clave de fá e linhas suplementares', { exact: true })).toBeVisible();
  // the last part finished the stage: its silver sticker and the part's, in one card (Fase 9.2)
  await expect(page.locator('[data-earned] svg[data-tier="stage"]')).toHaveCount(1);
  await expect(page.locator('[data-earned] svg[data-tier="part"]')).toHaveCount(1);
  // the test API opens every built stage, as homologação: T5 opens, as any next stage (in
  // production, where T5 is not authorized, it would be "A T5 chega em breve.")
  await expect(page.getByText('T5 aberta!')).toBeVisible();
  await expect(page.getByText(ptBR.trail.stages.T5).first()).toBeVisible();
});
