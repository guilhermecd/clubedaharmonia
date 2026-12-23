import { ptBR } from '@clube/i18n';
import { type Page, expect, test } from '@playwright/test';
import { answerOnScreen, fastSounds, trackRounds } from './support/trial';

/** The page itself never scrolls sideways: wide tables scroll inside their own box. */
async function expectNoSideScroll(page: Page) {
  const [content, screen] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(content).toBeLessThanOrEqual(screen!);
}

test('a teacher gives a task, the student sees it, and the teacher follows the class', async ({
  page,
  browser,
}, info) => {
  // teacher, school and class
  // before the page loads: the rounds wait less for their sounds
  await fastSounds(page);
  await page.goto('/teacher/register');
  await page.getByLabel(ptBR.fields.name).fill('Bia');
  await page.getByLabel(ptBR.fields.email).fill(`task-${info.project.name}-${Date.now()}@test.local`);
  await page.getByLabel(ptBR.fields.password).fill('uma senha longa');
  await page.getByRole('button', { name: ptBR.teacherRegister.submit }).click();
  await page.getByLabel(ptBR.createSchool.name).fill('Escola da Bia');
  await page.getByRole('button', { name: ptBR.createSchool.submit }).click();
  await page.getByRole('link', { name: ptBR.teacherHome.newClassroom }).click();
  await page.getByLabel(ptBR.createClassroom.name).fill('Teoria 1');
  await page.getByRole('button', { name: ptBR.createClassroom.submit }).click();
  const inviteCode = (await page.getByTestId('invite-code').textContent())?.trim() ?? '';

  // a student joins on another device: no task yet
  const device = await browser.newContext();
  const student = await device.newPage();
  await student.goto('/student/access');
  await student.getByLabel(ptBR.fields.inviteCode).fill(inviteCode);
  await student.getByLabel(ptBR.fields.nickname).fill('Téo');
  await student.getByLabel(ptBR.fields.pin).fill('1111');
  await student.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
  const trailCard = student.getByRole('region', { name: /Trilha/ });
  await expect(trailCard).toContainText('T1');
  await expect(trailCard).not.toContainText(ptBR.teaching.pill);

  // Passar tarefa: T2 without its first part
  await page.getByRole('link', { name: ptBR.teaching.giveTask }).click();
  await page.getByRole('checkbox', { name: /^T2\.1/ }).uncheck();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: ptBR.teaching.task.submit }).click();
  await expect(page.getByRole('heading', { name: ptBR.teaching.taskCard.title })).toBeVisible();
  await expect(page.getByText(`${ptBR.teaching.taskCard.notStarted}: 1`)).toBeVisible();
  await expectNoSideScroll(page);

  // the student's card leads to the task's stage, opened for them
  await student.reload();
  await expect(trailCard).toContainText(ptBR.teaching.pill);
  await expect(trailCard).toContainText('T2');
  await expect(trailCard).toContainText('Prof. Bia pediu até');

  // the list of tasks, in a table that fits or in cards
  await page.goto(`${page.url()}/assignments`);
  await expect(page.getByText('1 tarefa', { exact: true })).toBeVisible();
  await expect(page.getByText('0 de 1', { exact: true })).toBeVisible();
  await expect(page.getByText(ptBR.teaching.tasks.onTime)).toBeVisible();
  await expectNoSideScroll(page);
  if (info.project.name === 'desktop') {
    for (const width of [701, 1101, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const cut = await page
        .getByRole('table')
        .evaluate((table) => table.parentElement!.scrollWidth - table.parentElement!.clientWidth);
      expect(cut, `table at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
  await page.goBack();

  // the class trail, then the student's report
  await page.getByRole('link', { name: ptBR.teaching.classTrail }).click();
  await page.getByRole('button', { name: ptBR.teaching.trail.showStudents }).click();
  await expect(page.getByRole('img', { name: 'T2: na parte T2.2, aberta pelo professor' })).toBeVisible();
  await expectNoSideScroll(page);

  // the teacher tries T1.2, closed for the class: level, card, a whole round, and back to the same list
  const mode = page.getByText(ptBR.trial.mode);
  await page.evaluate(() => localStorage.setItem('clube.volumeChecked', '1'));
  await page.getByRole('button', { name: `T1 · ${ptBR.trail.stages.T1}` }).click();
  await expect(page.getByRole('link', { name: 'Experimentar a T1.2' })).toBeVisible();

  // checking a part releases it to the class at once: the student plays it; closing locks it again
  const part = page.getByRole('checkbox', { name: 'Liberar T1.4 para a turma toda' });
  const saved = () => page.waitForResponse((r) => r.url().endsWith('/trail/released') && r.ok());
  const studentPart = student.getByRole('button', { name: `${ptBR.trail.continue}: ${ptBR.trail.substages.T1[4]}` });
  for (const released of [true, false]) {
    await Promise.all([saved(), part.click()]);
    await expect(page.getByRole('status')).toHaveText(
      released ? 'T1.4 liberada para a turma toda.' : 'T1.4 fechada para a turma.',
    );
    await student.goto('/student/trail/T1');
    await expect(studentPart).toHaveCount(released ? 1 : 0);
  }
  await student.goto('/student');
  if (info.project.name === 'desktop') {
    for (const width of [701, 900, 1101, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const cut = await page
        .getByRole('table')
        .first()
        .evaluate((table) => table.parentElement!.scrollWidth - table.parentElement!.clientWidth);
      expect(cut, `trail at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
  await expectNoSideScroll(page);
  const round = trackRounds(page);
  await page.getByRole('link', { name: 'Experimentar a T1.2' }).click();
  await expect(page.getByRole('radio', { name: /^Nível 1/ })).toBeChecked();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: ptBR.trial.next }).click();
  await expect(page.getByRole('heading', { name: ptBR.trail.card.T1[2].title })).toBeVisible();
  await page.getByRole('button', { name: ptBR.trail.card.start }).click();
  await expect(mode).toBeVisible();
  const sessionId = await round();
  for (let i = 0; i < 10; i++) {
    // 2.0: the sound question is chosen, then sent with "Pronto"
    await answerOnScreen(page, sessionId, i);
    await page.getByRole('button', { name: ptBR.round.continue }).click();
  }
  await expect(page.getByRole('heading', { name: ptBR.round.resultTitle })).toBeVisible();
  await expect(mode).toBeVisible();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: ptBR.trial.backToClass }).click();
  await expect(page.getByRole('link', { name: 'Experimentar a T1.2' })).toBeVisible();
  await page.getByRole('button', { name: ptBR.teaching.trail.showStudents }).click();
  await expect(page.getByRole('img', { name: 'T2: na parte T2.2, aberta pelo professor' })).toBeVisible();

  await page.getByRole('link', { name: 'Téo' }).click();
  await expect(page.getByRole('heading', { name: 'Téo', level: 1 })).toBeVisible();
  await expect(page.getByText('T2.2 · nível 1')).toBeVisible();
  await page.getByRole('button', { name: /^Abrir a T2\.3/ }).click();
  await expect(page.getByRole('status')).toContainText('T2.3');
  await expectNoSideScroll(page);

  // the teacher cancels the task: the student no longer sees it
  await page.getByRole('link', { name: ptBR.teaching.classTrail }).click();
  await page.getByRole('link', { name: 'Teoria 1' }).click();
  await page.getByRole('button', { name: ptBR.teaching.taskCard.cancel }).click();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: ptBR.teaching.taskCard.cancelConfirm }).click();
  await expect(page.getByText(ptBR.teaching.taskCard.none)).toBeVisible();
  await student.reload();
  await expect(trailCard).toContainText('T2');
  await expect(trailCard).not.toContainText(ptBR.teaching.pill);
  await device.close();
});
