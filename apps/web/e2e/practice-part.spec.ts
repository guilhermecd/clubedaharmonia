import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { query } from './support/answers';
import { answerOnScreen, fastSounds, trackRounds, uniqueTag } from './support/trial';

const titles = ptBR.trail.substages as unknown as Record<string, Record<string, string>>;

/**
 * A part done stays done on the trail and is trained in the Treino livre: "Treinar" on the stage
 * screen opens a round of that part, taken up again after a reload, and back to the stage.
 */
test('"Treinar" on a part done: a Treino livre of the part, taken up after a reload, the trail untouched', async ({
  page,
  request,
}, info) => {
  const api = async (path: string, data: object, token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await request.post(`${E2E_API_URL}${path}`, { headers, data });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  const prefix = `pp-${uniqueTag(info)}`;
  const teacher = await api('/auth/teachers/register', {
    name: 'Bia',
    email: `${prefix}@test.local`,
    password: 'uma senha longa',
  });
  const school = await api('/schools', { name: 'Escola' }, teacher.accessToken);
  const classroom = await api('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, teacher.accessToken);
  const lia = await api('/auth/students/join', { inviteCode: classroom.inviteCode, nickname: 'Lia', pin: '1234' });
  // T1.1 done (its stamp earned), T1.2 open on level 1
  await query(
    `insert into stage_progress (id, student_id, classrooms_id, stage, substage, level, good_rounds, completed_at, updated_at)
     values (gen_random_uuid(), $1, $2, 'T1', 'T1.1', 1, 2, now(), now()),
            (gen_random_uuid(), $1, $2, 'T1', 'T1.2', 1, 0, null, now())`,
    [lia.user.id, classroom.id],
  );
  const progress = () =>
    query(
      `select substage, level, good_rounds, completed_at from stage_progress where student_id = $1 order by substage`,
      [lia.user.id],
    ).then((r) => r.rows);
  const before = await progress();

  await fastSounds(page);
  await page.addInitScript((s) => {
    localStorage.setItem('clube.session', s);
    localStorage.setItem('clube.volumeChecked', '1');
  }, JSON.stringify(lia));
  await page.goto('/student/trail/T1');
  const train = page.getByRole('link', { name: `${ptBR.trail.trainPart.replace('{{title}}', titles.T1!['1']!)}` });
  await expect(train).toBeVisible();
  // the main action is still "Continuar", and nothing goes off the side of the phone
  await expect(page.getByRole('button', { name: /^Continuar: / })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const card = page.getByRole('listitem').filter({ has: train });
  const [cardBox, trainBox] = [await card.boundingBox(), await train.boundingBox()];
  expect(trainBox!.x + trainBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
  expect(trainBox!.height).toBeGreaterThanOrEqual(48);

  const round = trackRounds(page);
  await train.click();
  const sessionId = await round();
  await expect(page.getByText(`${ptBR.modes.practice.name} · T1.1`)).toBeVisible();
  for (let position = 0; position < 3; position++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${position + 1} de 10` })).toBeVisible();
    await answerOnScreen(page, sessionId, position);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }

  // the page reloads: the same round of the part is offered, never drawn again
  const opened: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/practice/rounds')) opened.push(r.url());
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: ptBR.round.resumeTitle })).toBeVisible();
  await page.getByRole('button', { name: ptBR.round.resumeContinue }).click();
  await expect(page.getByRole('progressbar', { name: 'Pergunta 4 de 10' })).toBeVisible();
  expect(opened).toEqual([]);
  for (let position = 3; position < 10; position++) {
    await expect(page.getByRole('progressbar', { name: `Pergunta ${position + 1} de 10` })).toBeVisible();
    await answerOnScreen(page, sessionId, position);
    await expect(page.getByRole('status')).toHaveAttribute('data-result', 'correct');
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }

  // a practice result (never "Parte concluída", never a stamp), and back to the stage
  await page.getByRole('button', { name: ptBR.trail.result.backToStage }).click();
  await expect(page).toHaveURL(/\/student\/trail\/T1$/);
  await expect(train).toBeVisible();
  expect(await progress()).toEqual(before);
  const session = await query(`select mode, stage, substage, correct_count from game_sessions where id = $1`, [
    sessionId,
  ]);
  expect(session.rows[0]).toEqual({ mode: 'free_practice', stage: 'T1', substage: 'T1.1', correct_count: 10 });
});
