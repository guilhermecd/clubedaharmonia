import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { answerOnScreen, fastSounds, trackRounds, uniqueTag } from './support/trial';

/**
 * Fase 7.1: a round interrupted goes on where it stopped. The page is reloaded after 6 answers of
 * 10, and an answer given without internet is sent when it comes back, never twice.
 */
test('a reloaded round goes on at question 7, and an answer given offline is sent when the internet is back', async ({
  page,
  context,
  request,
}, info) => {
  const prefix = `rr-${uniqueTag(info)}`;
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

  await fastSounds(page);
  await page.goto('/student/access');
  await page.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
  await page.getByLabel(ptBR.fields.nickname).fill('Lia');
  await page.getByLabel(ptBR.fields.pin).fill('1234');
  await page.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
  await expect(page.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();
  await request.post(`${E2E_API_URL}/classrooms/${classroom.id}/trail/unlock`, {
    headers: auth,
    data: { substage: 'T3.4' },
  });

  const round = trackRounds(page);
  await page.getByRole('link', { name: ptBR.trail.openMap, exact: true }).click();
  await page.getByRole('link', { name: /T3 · Pauta e clave de sol/ }).click();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  const sessionId = await round();
  for (let position = 0; position < 6; position++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${position + 1} de 10` })).toBeVisible();
    await answerOnScreen(page, sessionId, position);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }

  // the page reloads (a crash, a refresh): the round is offered, not drawn again
  const opened: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/trail/rounds')) opened.push(r.url());
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: ptBR.round.resumeTitle })).toBeVisible();
  await expect(page.getByText('Você já respondeu 6 de 10 perguntas.')).toBeVisible();
  await page.getByRole('button', { name: ptBR.round.resumeContinue }).click();
  await expect(page.getByRole('progressbar', { name: 'Pergunta 7 de 10' })).toBeVisible();
  expect(opened).toEqual([]);

  // no internet: the answer is not said to be saved; it goes when the internet comes back
  await context.setOffline(true);
  await answerOnScreen(page, sessionId, 6);
  await expect(page.getByText(ptBR.round.offline)).toBeVisible();
  await expect(page.getByRole('button', { name: ptBR.round.sendAgain })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
  await page.getByRole('button', { name: ptBR.round.continue }).click();
  await expect(page.getByRole('progressbar', { name: 'Pergunta 8 de 10' })).toBeVisible();
});
