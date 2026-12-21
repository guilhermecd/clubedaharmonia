import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { answerOnScreen, fastSounds, trackRounds } from './support/trial';

test('a student plays the Desafio do dia, then trains the errors in the Revisão', async ({ page, request }, info) => {
  const prefix = `modes-${info.project.name}-${Date.now()}`;
  const teacher = await (
    await request.post(`${E2E_API_URL}/auth/teachers/register`, {
      data: { name: 'Bia', email: `${prefix}@test.local`, password: 'uma senha longa' },
    })
  ).json();
  const auth = { Authorization: `Bearer ${teacher.accessToken}` };
  const school = await (
    await request.post(`${E2E_API_URL}/schools`, { headers: auth, data: { name: 'Escola' } })
  ).json();
  const classroom = await (
    await request.post(`${E2E_API_URL}/classrooms`, { headers: auth, data: { schoolId: school.id, name: 'Teoria 1' } })
  ).json();

  // before the page loads: the rounds wait less for their sounds
  await fastSounds(page);
  await page.goto('/student/access');
  await page.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
  await page.getByLabel(ptBR.fields.nickname).fill('Lia');
  await page.getByLabel(ptBR.fields.pin).fill('1234');
  await page.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
  await expect(page.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();

  const round = trackRounds(page);
  await page.getByRole('button', { name: ptBR.modes.challenge.play }).click();
  await page.getByRole('button', { name: ptBR.modes.challenge.start }).click();
  // the first round with sound asks about the volume
  await page.getByRole('button', { name: ptBR.volume.yes }).click();
  const sessionId = await round();
  for (let question = 1; question <= 10; question++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${question} de 10` })).toBeVisible();
    // wrong when the type has a wrong answer: those go to the Revisão
    await answerOnScreen(page, sessionId, question - 1, false);
    await expect(page.getByRole('status')).toBeVisible();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  await expect(page.getByText(ptBR.modes.result.score)).toBeVisible();
  const size = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(size).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: ptBR.modes.result.backHome }).click();

  // one try a day: the card shows the result now
  await expect(page.getByText(ptBR.modes.challenge.tomorrow)).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.modes.challenge.play })).toHaveCount(0);

  // the wrong answers are in the Revisão
  await page.getByRole('link', { name: /Revisão/ }).click();
  await expect(page.getByRole('heading', { name: /erros? para treinar/ })).toBeVisible();
  await page.getByRole('button', { name: /^Revisar/ }).click();
  await expect(page.getByRole('progressbar', { name: /^Pergunta 1 de \d+$/ })).toBeVisible();
});
