import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { answerOnScreen, fastSounds, trackRounds } from './support/trial';

const PARTS = ['T3.1', 'T3.2', 'T3.3', 'T3.4', 'T3.5', 'T3.6', 'T3.7', 'T3.8'];
/** The parts whose example card has a staff. */
const CARDS = ['T3.1', 'T3.2', 'T3.3', 'T3.5'];

test('T3: every card and every part fits the screen, before and after an answer', async ({ page, request }, info) => {
  test.slow();
  const prefix = `t3-${info.project.name}-${Date.now()}`;
  const post = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
    return response.json();
  };
  const { accessToken: teacher } = await post('/auth/teachers/register', {
    name: 'Bia',
    email: `${prefix}@test.local`,
    password: 'uma senha longa',
  });
  const school = await post('/schools', { name: 'Escola' }, teacher);
  const classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher);

  // before the page loads: the rounds wait less for their sounds
  await fastSounds(page);
  await page.goto('/student/access');
  await page.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
  await page.getByLabel(ptBR.fields.nickname).fill('Lia');
  await page.getByLabel(ptBR.fields.pin).fill('1234');
  await page.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
  await expect(page.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('clube.volumeChecked', '1'));
  for (const substage of PARTS) await post(`/classrooms/${classroom.id}/trail/unlock`, { substage }, teacher);

  const fits = async (where: string) => {
    const size = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight - window.innerHeight,
      width: document.documentElement.scrollWidth - window.innerWidth,
      // the round clips what does not fit, and the answers would go under the feedback
      covered:
        Math.max(0, ...[...document.querySelectorAll('section button')].map((b) => b.getBoundingClientRect().bottom)) -
        (document.querySelector('[role=status]')?.getBoundingClientRect().top ?? window.innerHeight),
    }));
    expect(size.width, `${where}: sideways`).toBeLessThanOrEqual(0);
    if (info.project.name.includes('phone')) expect(size.height, `${where}: down`).toBeLessThanOrEqual(0);
    if (info.project.name.includes('phone'))
      expect(size.covered, `${where}: under the feedback`).toBeLessThanOrEqual(0);
  };

  for (const part of CARDS) {
    await page.goto(`/student/trail/part/${part}`);
    await expect(page.getByRole('img').locator('svg').first()).toBeVisible();
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sideways, `${part} card`).toBeLessThanOrEqual(0);
  }

  const round = trackRounds(page);
  for (const part of PARTS) {
    await page.goto(`/student/trail/part/${part}/play`);
    const answers = page.getByRole('region', { name: 'Respostas' });
    const buttons = answers.getByRole('button');
    await expect(buttons.first()).toBeVisible();
    const sessionId = await round();
    // the types of a round come in any order: 4 questions meet most of them
    for (let question = 1; question <= 4; question++) {
      await expect(page.getByRole('progressbar', { name: `Pergunta ${question} de 10` })).toBeVisible();
      const where = `${part} question ${question}`;
      await fits(where);
      // piano keys have their own size (--tecla-piano)
      const piano = (await answers.getByRole('button', { name: /^Tecla / }).count()) > 0;
      if (!piano) {
        for (const button of await buttons.all()) {
          const box = (await button.boundingBox())!;
          expect(Math.min(box.width, box.height), `${where} target`).toBeGreaterThanOrEqual(48);
        }
      }
      await answerOnScreen(page, sessionId, question - 1);
      const next = page.getByRole('button', { name: ptBR.round.continue });
      await expect(next).toBeVisible();
      await fits(`${where} answered`);
      await next.click();
    }
  }
});
