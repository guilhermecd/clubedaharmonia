import { gameOf } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { type PitchedNote, diatonicShift, midiOf } from '@clube/theory';
import { type APIRequestContext, type Page, type TestInfo, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { giveAnswer, query, rightAnswers } from './support/answers';

/** A question of T4 as the API sends it (the fields these tests read). */
interface Question {
  kind: string;
  cards?: { note: { letter: string }; letter: string }[];
  pairCards?: { note: { letter: string } }[];
  partners?: { note: { letter: string } }[];
  ask?: string;
  names?: string[];
  notes?: { letter: string }[];
  prompt?: { type?: string; clefSign?: string; note?: { letter: string; octave: number } };
  start?: number;
  minStep?: number;
  maxStep?: number;
}

/**
 * Tells apart the e-mails of tests that start at the same moment: several tests of one part run
 * in parallel in the same project, and the time alone gave two of them the same e-mail (409).
 */
const uniqueTag = (info: TestInfo) =>
  `${info.project.name}-${info.testId.slice(-8)}-${info.repeatEachIndex}-${info.retry}-${Date.now()}`;

/** A new teacher, signed in on the page, opens a trial round of a part. */
async function tryRound(
  page: Page,
  request: APIRequestContext,
  info: TestInfo,
  part: string,
  level = 1,
  seed?: number,
  version?: '2.0',
): Promise<{ sessionId: string; questions: Question[] }> {
  const post = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
    return response.json();
  };
  const teacher = await post('/auth/teachers/register', {
    name: 'Bia',
    email: `t4-${part}-${uniqueTag(info)}@test.local`,
    password: 'uma senha longa',
  });
  const school = await post('/schools', { name: 'Escola' }, teacher.accessToken);
  const classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher.accessToken);
  await page.addInitScript((session) => {
    localStorage.setItem('clube.session', session);
    localStorage.setItem('clube.volumeChecked', '1');
  }, JSON.stringify(teacher));
  // a fixed seed plays a known round (the test API runs with PREVIEW_PARTS)
  if (seed !== undefined) {
    await page.route('**/trial-rounds', (route) =>
      route.continue({ postData: JSON.stringify({ ...route.request().postDataJSON(), seed }) }),
    );
  }
  const opened = page.waitForResponse((r) => r.url().includes('trial-rounds') && r.request().method() === 'POST');
  await page.goto(
    `/teacher/classrooms/${classroom.id}/try/${part}/play?level=${level}${version ? `&version=${version}` : ''}`,
  );
  return (await (await opened).json()) as { sessionId: string; questions: Question[] };
}

/** The same, for its questions alone. */
const tryPart = async (...args: Parameters<typeof tryRound>) => (await tryRound(...args)).questions;

/** The white key next to a key on the keyboard shown (above it, or below at the top). */
function nextWhite(keyboard: { first: PitchedNote; whiteKeys: number }, key: number): number {
  const keys = Array.from({ length: keyboard.whiteKeys }, (_, i) => midiOf(diatonicShift(keyboard.first, i)));
  const at = keys.indexOf(key);
  return keys[at + 1] ?? keys[at - 1]!;
}

/** Nothing scrolls on a phone, and no answer is under the feedback. */
async function fits(page: Page, info: TestInfo) {
  if (!info.project.name.includes('phone')) return;
  const size = await page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    covered:
      Math.max(0, ...[...document.querySelectorAll('section button')].map((b) => b.getBoundingClientRect().bottom)) -
      (document.querySelector('[role=status]')?.getBoundingClientRect().top ?? window.innerHeight),
  }));
  expect(Math.max(size.down, size.sideways, size.covered)).toBeLessThanOrEqual(0);
}

test('Ache o erro: find the wrong card, miss it, and go on', async ({ page, request }, info) => {
  const questions = await tryPart(page, request, info, 'T4.4');
  const feedback = page.getByRole('status');
  let seen = 0;
  for (const [i, question] of questions.entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    const buttons = page.getByRole('region', { name: 'Respostas' }).getByRole('button');
    if (question.cards) {
      const wrongCard = question.cards.findIndex((card) => card.letter !== card.note.letter);
      const right = seen++ === 0;
      await expect(page.getByRole('heading', { name: ptBR.staff.spot.question })).toBeVisible();
      await expect(buttons).toHaveCount(4);
      await fits(page, info);
      await buttons.nth(right ? wrongCard : (wrongCard + 1) % 4).click();
      // while a card sounds, the notes of the others step back
      if (right) await expect(page.locator('main .vf-stavenote[opacity]')).toHaveCount(3);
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
  for (const [i, { pairCards, names }] of questions.entries()) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` })).toBeVisible();
    const answers = page.getByRole('region', { name: 'Respostas' });
    if (pairCards && names) {
      const right = seen++ === 0;
      const cards = answers.locator('[data-look]');
      const ready = page.getByRole('button', { name: ptBR.staff.pairs.ready });
      const matches = pairCards.map((card) => names.indexOf(card.note.letter));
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
  for (const [i, { start, minStep, maxStep }] of questions.entries()) {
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
  for (const { kind, pairCards, partners } of questions) {
    seen.add(kind);
    if (kind === 'pairs') {
      const cards = page.locator('button[data-look]');
      for (const [i, { note }] of pairCards!.entries()) {
        await cards.nth(i).click();
        await cards.nth(3 + partners!.findIndex((p) => p.note.letter === note.letter)).click();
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

test('Hastes: every question fits, and the wrong stem shows next to the right one', async ({ page, request }, info) => {
  const questions = await tryPart(page, request, info, 'T4.8');
  for (const { kind, ask } of questions) {
    await expect(page.locator('main .vf-stavenote').first()).toBeVisible();
    // the stem asked about is not drawn before the answer; VexFlow's own stems never are
    const stems = kind === 'stemSpot' ? 4 : ask === 'whichStem' ? 2 : 0;
    await expect(page.locator('main line.stem')).toHaveCount(stems);
    await expect(page.locator('main .vf-stem')).toHaveCount(0);
    await fits(page, info);
    await page.locator('button[data-state=idle]').first().click();
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.locator('main line.stem-old')).toHaveCount(kind === 'stemSpot' ? 1 : 0);
    await expect(page.locator('main line.stem')).toHaveCount(stems || 1);
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
});

for (const level of [1, 2]) {
  test(`Leia e toque, level ${level}: the sequence and the keyboard fit, before and after the answer`, async ({
    page,
    request,
  }, info) => {
    const questions = await tryPart(page, request, info, 'T4.7', level);
    const feedback = page.getByRole('status');
    let sequences = 0;
    for (const { kind, names, notes } of questions) {
      await expect(page.locator('main .vf-stavenote').first()).toBeVisible();
      if (kind === 'sequence') {
        // the first one in order; the others from the end
        const right = sequences++ === 0;
        const answer = notes!.map((n) => names!.indexOf(n.letter));
        const cards = page.getByRole('group', { name: ptBR.sequence.cards }).getByRole('button');
        const ready = page.getByRole('button', { name: ptBR.sequence.ready });
        for (const card of right ? answer : [...answer].reverse()) {
          await expect(ready).toBeDisabled();
          await cards.nth(card).click();
        }
        await fits(page, info);
        await ready.click();
        await expect(feedback).toHaveAttribute('data-result', right ? 'correct' : /partial|wrong/);
        await expect(page.locator('[data-result=correct], [data-result=wrong]').first()).toBeVisible();
      } else {
        await fits(page, info);
        const keyboard = page.getByRole('group', { name: `Teclado com ${level === 1 ? 8 : 15} teclas brancas` });
        await expect(keyboard.locator('[data-middle-c]')).toHaveCount(level === 1 ? 0 : 1);
        // level 1 is never dragged, on any screen
        if (level === 1) {
          expect(await keyboard.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(1);
        }
        await keyboard.getByRole('button').first().click();
        await expect(feedback).toHaveAttribute('data-result', /correct|wrong/);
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
 * explanation takes 3 lines: the feedback covered 25.6 px of the keys. Seed 76 draws it as the
 * 2nd question of level 2.
 */
test('Leia e toque, level 2: Si5 answered wrong leaves the whole keyboard above the feedback', async ({
  page,
  request,
}, info) => {
  const SI5_SEED = 76;
  const { questions } = await tryRound(page, request, info, 'T4.7', 2, SI5_SEED);
  // the seed still draws it: if the draw changes, find the new seed (see the comment above)
  expect(questions[1]).toMatchObject({ kind: 'find', prompt: { type: 'staff', note: { letter: 'B', octave: 5 } } });
  expect(questions[1]!.prompt?.clefSign).toBeUndefined();
  const feedback = page.getByRole('status');
  const keyboard = page.getByRole('group', { name: 'Teclado com 15 teclas brancas' });
  // the 1st question, right or wrong, only to get to the 2nd
  await expect(page.locator('main .vf-stavenote').first()).toBeVisible();
  await keyboard.getByRole('button').first().click();
  await expect(feedback).toHaveAttribute('data-result', /correct|wrong/);
  await page.getByRole('button', { name: ptBR.round.continue }).click();
  // Si5, wrong: the lowest key, far from it
  await expect(page.locator('main .vf-stavenote').first()).toBeVisible();
  await fits(page, info);
  await keyboard.getByRole('button').first().click();
  await expect(feedback).toHaveAttribute('data-result', 'wrong');
  await fits(page, info);
});

/** Plays the 10 questions of a round on the screen, all right, and stops at its result. */
async function playRound(page: Page, info: TestInfo, sessionId: string): Promise<Set<string>> {
  const questions = await rightAnswers(sessionId);
  expect(questions).toHaveLength(10);
  for (const [i, { question, answer }] of questions.entries()) {
    const where = `question ${i + 1}, ${question.kind}`;
    await expect(page.getByRole('progressbar', { name: `Pergunta ${i + 1} de 10` }), where).toBeVisible();
    await fits(page, info);
    await giveAnswer(page, question, answer);
    await expect(page.getByRole('status'), where).toHaveAttribute('data-result', 'correct');
    await fits(page, info);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  return new Set(questions.map(({ question }) => gameOf(question)));
}

// version 2.0, tried before it is switched on: the new questions (VIZ, REL, SUP, SEQ-N) fit too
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
      const { sessionId } = await tryRound(page, request, info, part, level, seed, '2.0');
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
    const { sessionId } = await tryRound(page, request, info, part, level, 5, '2.0');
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
  const questions = await tryPart(page, request, info, 'T4.7', 2);
  const seen = new Set<string>();
  for (const { kind, names, prompt } of questions) {
    if (kind === 'sequence') {
      const cards = page.getByRole('group', { name: ptBR.sequence.cards }).getByRole('button');
      for (let i = 0; i < names!.length - 1; i++) await cards.nth(i).click();
      await page.getByRole('button', { name: ptBR.sequence.ready }).click();
    } else {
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
        // bass clef: the Dó central is near the right end; treble: near the left end
        const bass = prompt?.clefSign === 'bass';
        seen.add(bass ? 'right' : 'left');
        const line = page.getByText(bass ? ptBR.keyboard.middleCOnTheRight : ptBR.keyboard.middleCOnTheLeft);
        await expect(line).toBeVisible();
        await expect(dotLine).toHaveCount(0);
        await expect(page.getByText(ptBR.keyboard.drag)).toBeHidden();
        await fits(page, info);
        const before = (await keyboard.boundingBox())!.y;
        await keyboard.evaluate((box, end) => (box.scrollLeft = end ? box.scrollWidth : 0), bass);
        await expect(dotLine).toBeVisible();
        await expect(line).toHaveCount(0);
        // the keys do not move under the finger
        expect((await keyboard.boundingBox())!.y).toBe(before);
      }
      await fits(page, info);
      await keyboard.getByRole('button').first().click();
    }
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  // on a computer the 15 keys fit: the Dó central is always there
  if (info.project.name === 'desktop') expect([...seen]).toEqual(['inView']);
  else expect(seen.has('left') || seen.has('right')).toBe(true);
});

test('Revisão: the 3rd good round of level 2 finishes the T4', async ({ page, request }, info) => {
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
  await expect(page.getByText('T4 concluída')).toBeVisible();
  // the next stage has no parts yet
  await expect(page.getByText('A T5 chega em breve.')).toBeVisible();
});
