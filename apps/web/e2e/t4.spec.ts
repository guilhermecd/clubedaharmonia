import { ptBR } from '@clube/i18n';
import { type APIRequestContext, type Page, type TestInfo, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

/** A question of T4 as the API sends it (the fields these tests read). */
interface Question {
  kind: string;
  cards?: { note: { letter: string }; letter: string }[];
  pairCards?: { note: { letter: string } }[];
  partners?: { note: { letter: string } }[];
  ask?: string;
  names?: string[];
  start?: number;
  minStep?: number;
  maxStep?: number;
}

/** A new teacher, signed in on the page, opens a trial round of a part. Returns its questions. */
async function tryPart(
  page: Page,
  request: APIRequestContext,
  info: TestInfo,
  part: string,
  level = 1,
): Promise<Question[]> {
  const post = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
    return response.json();
  };
  const teacher = await post('/auth/teachers/register', {
    name: 'Bia',
    email: `t4-${part}-${info.project.name}-${Date.now()}@test.local`,
    password: 'uma senha longa',
  });
  const school = await post('/schools', { name: 'Escola' }, teacher.accessToken);
  const classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher.accessToken);
  await page.addInitScript((session) => {
    localStorage.setItem('clube.session', session);
    localStorage.setItem('clube.volumeChecked', '1');
  }, JSON.stringify(teacher));
  const opened = page.waitForResponse((r) => r.url().includes('trial-rounds') && r.request().method() === 'POST');
  await page.goto(`/teacher/classrooms/${classroom.id}/try/${part}/play?level=${level}`);
  return ((await (await opened).json()) as { questions: Question[] }).questions;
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
