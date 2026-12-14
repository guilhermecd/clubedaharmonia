import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

test('a student plays a T2.1 round on the keyboard, with nothing scrolling on the phone', async ({
  page,
  request,
}, info) => {
  const prefix = `kb-${info.project.name}-${Date.now()}`;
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

  await page.goto('/student/access');
  await page.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
  await page.getByLabel(ptBR.fields.nickname).fill('Lia');
  await page.getByLabel(ptBR.fields.pin).fill('1234');
  await page.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
  await expect(page.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();

  const unlock = await request.post(`${E2E_API_URL}/classrooms/${classroom.id}/trail/unlock`, {
    headers: auth,
    data: { stage: 'T2' },
  });
  expect((await unlock.json()).opened).toBe(1);

  await page.getByRole('link', { name: /Trilha/ }).click();
  await page.getByRole('link', { name: /T2 · Notas no teclado/ }).click();
  await page.getByRole('button', { name: /^Continuar/ }).click();

  const noScroll = async () => {
    const size = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight - window.innerHeight,
      width: document.documentElement.scrollWidth - window.innerWidth,
    }));
    expect(size.width).toBeLessThanOrEqual(0);
    if (info.project.name.includes('phone')) expect(size.height).toBeLessThanOrEqual(0);
  };

  // the round mixes the 4 types of T2.1
  const types = new Set<string>();
  for (let question = 1; question <= 10; question++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${question} de 10` })).toBeVisible();
    const title = (await page.getByRole('heading', { level: 1 }).textContent()) ?? '';
    types.add(title.replace(/[23]/, 'N'));
    await noScroll();
    // a lit group to count has 2 buttons; the others are answered on the keyboard
    const counting = title.startsWith('Quantas pretas');
    await page.getByRole('button', { name: counting ? /^2/ : 'Tecla preta 1', exact: !counting }).click();
    await expect(page.getByRole('status')).toContainText(/Isso!|Era |São /);
    await noScroll();
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }

  expect([...types].sort()).toEqual([
    'Quantas pretas tem este grupo?',
    'Toque a branca entre as N pretas',
    'Toque a branca logo à esquerda do grupo de N',
    'Toque num grupo de N teclas pretas',
  ]);
  await expect(page.getByText(/^Você acertou \d+ de 10\./)).toBeVisible();
  await expect(page.getByRole('list', { name: 'Respostas da rodada' }).getByRole('listitem')).toHaveCount(10);
});
