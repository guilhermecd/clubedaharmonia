import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { answerOnScreen, fastSounds, trackRounds } from './support/trial';

test('a student opens T3 on the trail and plays a whole round, with nothing scrolling on the phone', async ({
  page,
  request,
}, info) => {
  // a teacher with a classroom, and a student in it (through the API)
  const prefix = `rl-${info.project.name}-${Date.now()}`;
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

  // the teacher opens T3 by hand for the class (the students in it now)
  const unlock = await request.post(`${E2E_API_URL}/classrooms/${classroom.id}/trail/unlock`, {
    headers: auth,
    data: { substage: 'T3.4' },
  });
  expect((await unlock.json()).opened).toBe(1);

  // start → trail → T3 → the part the teacher opened
  const round = trackRounds(page);
  await page.getByRole('link', { name: ptBR.trail.openMap, exact: true }).click();
  await page.getByRole('link', { name: /T3 · Pauta e clave de sol/ }).click();
  await expect(page.getByText(new RegExp(ptBR.trail.openedByTeacherShort))).toBeVisible();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  // a name, "Qual delas é o Ré?" or "Esta nota é o Mi?", always under a staff
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion }).getByRole('button');
  await expect(answers.first()).toBeVisible();

  const noScroll = async () => {
    const size = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight - window.innerHeight,
      width: document.documentElement.scrollWidth - window.innerWidth,
    }));
    expect(size.width).toBeLessThanOrEqual(0);
    if (info.project.name.includes('phone')) expect(size.height).toBeLessThanOrEqual(0);
  };

  // leaving with answers asks first, in the app's own dialog
  const sessionId = await round();
  await answerOnScreen(page, sessionId, 0);
  // the API grades it first: the feedback shows, then leaving asks
  await expect(page.getByRole('button', { name: ptBR.round.continue })).toBeVisible();
  await page.getByRole('button', { name: ptBR.round.exit }).click();
  await expect(page.getByRole('dialog', { name: ptBR.round.exitTitle })).toBeVisible();
  await noScroll();
  await page.getByRole('button', { name: ptBR.round.keepPlaying }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: ptBR.round.continue }).click();

  for (let question = 2; question <= 10; question++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${question} de 10` })).toBeVisible();
    // always on a staff: to read, or to write on it
    await expect(page.locator('main .vf-stave, main svg').first()).toBeVisible();
    await noScroll();
    await answerOnScreen(page, sessionId, question - 1);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await noScroll();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }

  // the trail result: the API says how the part went
  await expect(page.getByText(/^Você acertou \d+ de 10\./)).toBeVisible();
  await expect(page.getByRole('list', { name: 'Respostas da rodada' }).getByRole('listitem')).toHaveCount(10);
  await noScroll();
  await page.getByRole('button', { name: ptBR.trail.result.backToStage }).click();
  await expect(page).toHaveURL(/\/student\/trail\/T3$/);
  // the credits of the sounds: a link on the student start screen, to the full text
  await page.goto('/student');
  await page.getByRole('link', { name: ptBR.credits.link }).click();
  await expect(page.getByText(ptBR.credits.piano)).toBeVisible();
});
