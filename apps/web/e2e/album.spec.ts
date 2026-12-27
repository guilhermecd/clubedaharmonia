import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { query } from './support/answers';
import { answerOnScreen, fastSounds, trackRounds, uniqueTag } from './support/trial';

/**
 * Meu álbum musical (Fase 9.2): the round that finishes the last part of T1 shows both stickers in
 * one card, the stage's silver one and the part's bronze one; the album then has T1's page full,
 * with its special sticker, and T2's page waiting. Nothing goes off the side of a phone.
 */
test('the last part of a stage: both stickers in one card, then the album with the stage done', async ({
  page,
  request,
}, info) => {
  test.slow();
  const api = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  const prefix = `album-${uniqueTag(info)}`;
  const teacher = await api('/auth/teachers/register', {
    name: 'Bia',
    email: `${prefix}@test.local`,
    password: 'uma senha longa',
  });
  const school = await api('/schools', { name: 'Escola' }, teacher.accessToken);
  const classroom = await api('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher.accessToken);
  const lia = await api('/auth/students/join', { inviteCode: classroom.inviteCode, nickname: 'Lia', pin: '1234' });
  // T1.2 to T1.7 finished before; T1.1 one good round away from done (its only level)
  await query(
    `insert into stage_progress (id, student_id, classrooms_id, stage, substage, level, good_rounds, completed_at, updated_at)
     select gen_random_uuid(), $1::uuid, $2::uuid, 'T1', s, 9, 2, now() - interval '1 day', now()
     from unnest(array['T1.2','T1.3','T1.4','T1.5','T1.6','T1.7']) as s
     union all
     select gen_random_uuid(), $1::uuid, $2::uuid, 'T1', 'T1.1', 1, 1, null, now()`,
    [lia.user.id, classroom.id],
  );

  await fastSounds(page);
  await page.addInitScript((s) => {
    localStorage.setItem('clube.session', s);
    localStorage.setItem('clube.volumeChecked', '1');
  }, JSON.stringify(lia));
  const round = trackRounds(page);
  await page.goto('/student/trail/part/T1.1/play');
  const sessionId = await round();
  for (let position = 0; position < 10; position++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${position + 1} de 10` })).toBeVisible();
    await answerOnScreen(page, sessionId, position);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }

  // one card, both stickers, said once
  await expect(page.getByRole('heading', { name: ptBR.trail.result.stageDoneTitle })).toBeVisible();
  const card = page.locator('[data-earned]');
  await expect(card.getByText(ptBR.trail.stamps.earnedBoth)).toBeVisible();
  await expect(card.locator('svg[data-tier="stage"]')).toHaveCount(1);
  await expect(card.locator('svg[data-tier="part"]')).toHaveCount(1);
  await expect(page.getByText(ptBR.trail.stamps.earned, { exact: true })).toHaveCount(0);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await sideways()).toBeLessThanOrEqual(0);
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/prata-conquista-${info.project.name}.png` });

  // the album: T1 full with its silver sticker, T2 (opened by the stage) waiting
  await page.goto('/student/stamps');
  await expect(page.getByRole('heading', { name: ptBR.trail.stamps.title, level: 1 })).toBeVisible();
  const t1 = page.getByRole('region', { name: 'T1 · O som' });
  await expect(t1.locator('svg[data-tier="stage"]')).toHaveCount(1);
  await expect(t1.locator('[data-sticker][data-earned]')).toHaveCount(7);
  await expect(t1.locator('[data-slot]')).toHaveCount(0);
  const t2 = page.getByRole('region', { name: 'T2 · Notas no teclado' });
  await expect(t2.locator('[data-slot="stage"]')).toHaveCount(1);
  await expect(t2.locator('[data-slot="part"]')).toHaveCount(8);
  await expect(page.getByRole('region', { name: /^T3 · / })).toHaveCount(0);
  expect(await sideways()).toBeLessThanOrEqual(0);
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/album-etapa-${info.project.name}.png`, fullPage: true });
  // opened again: the same stickers, nothing doubled
  await page.reload();
  await expect(t1.locator('[data-sticker][data-earned]')).toHaveCount(7);
  await expect(page.locator('svg[data-tier="stage"]')).toHaveCount(1);
});
