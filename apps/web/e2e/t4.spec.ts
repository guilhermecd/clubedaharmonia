import { ptBR } from '@clube/i18n';
import { type APIRequestContext, type Page, type TestInfo, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

/** A question of T4 as the API sends it (the fields these tests read). */
interface Question {
  kind: string;
  cards?: { note: { letter: string }; letter: string }[];
}

/** A new teacher, signed in on the page, opens a trial round of a part. Returns its questions. */
async function tryPart(page: Page, request: APIRequestContext, info: TestInfo, part: string): Promise<Question[]> {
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
  await page.goto(`/teacher/classrooms/${classroom.id}/try/${part}/play?level=1`);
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
