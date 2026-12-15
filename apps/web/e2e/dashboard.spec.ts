import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';

test('a teacher sets up a class on screen, a student joins, and gets a new PIN', async ({ page, browser }, info) => {
  const email = `bia-${info.project.name}-${Date.now()}@test.local`;

  // teacher: account, school, classroom
  await page.goto('/teacher/register');
  await page.getByLabel(ptBR.fields.name).fill('Bia');
  await page.getByLabel(ptBR.fields.email).fill(email);
  await page.getByLabel(ptBR.fields.password).fill('uma senha longa');
  await page.getByRole('button', { name: ptBR.teacherRegister.submit }).click();

  await page.getByLabel(ptBR.createSchool.name).fill('Escola da Bia');
  await page.getByRole('button', { name: ptBR.createSchool.submit }).click();
  await page.getByRole('link', { name: ptBR.teacherHome.newClassroom }).click();
  await page.getByLabel(ptBR.createClassroom.name).fill('Teoria 1');
  await page.getByLabel(ptBR.createClassroom.maxAccidentals).selectOption('2');
  await page.getByRole('button', { name: ptBR.createClassroom.submit }).click();

  const inviteCode = (await page.getByTestId('invite-code').textContent())?.trim() ?? '';
  expect(inviteCode).toMatch(/^[A-Z0-9]{6}$/);
  await expect(page.getByText(ptBR.classroom.noStudents)).toBeVisible();

  // student, on another device
  const studentDevice = await browser.newContext();
  const student = await studentDevice.newPage();
  await student.goto('/student/access');
  await student.getByLabel(ptBR.fields.inviteCode).fill(inviteCode);
  await student.getByLabel(ptBR.fields.nickname).fill('Téo');
  await student.getByLabel(ptBR.fields.pin).fill('1111');
  await student.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
  await expect(student.getByRole('heading', { name: 'Oi, Téo!' })).toBeVisible();

  // teacher sees the student and gives a new PIN
  await page.reload();
  await expect(page.getByText('Téo')).toBeVisible();
  await page.getByRole('button', { name: 'Novo PIN para Téo' }).click();
  const dialog = page.getByRole('dialog', { name: ptBR.classroom.resetPin });
  await dialog.getByRole('button', { name: ptBR.classroom.confirm }).click();
  const status = await dialog.getByRole('status').textContent();
  const newPin = status?.match(/(\d{4})/)?.[1] ?? '';
  expect(newPin).toMatch(/^\d{4}$/);
  await dialog.getByRole('button', { name: ptBR.classroom.pinNoted }).click();
  await expect(dialog).toHaveCount(0);

  // the old PIN no longer works, the new one does
  await student.getByRole('button', { name: ptBR.common.logout }).click();
  await student.goto('/student/access');
  await student.getByRole('radio', { name: ptBR.studentAccess.returning }).click();
  await student.getByLabel(ptBR.fields.inviteCode).fill(inviteCode);
  await student.getByLabel(ptBR.fields.nickname).fill('Téo');
  await student.getByLabel(ptBR.fields.pin).fill(newPin === '1111' ? '2222' : '1111');
  await student.getByRole('button', { name: ptBR.studentAccess.submitLogin }).click();
  await expect(student.getByRole('alert')).toHaveText(ptBR.errors.studentCredentials);
  await student.getByLabel(ptBR.fields.pin).fill(newPin);
  await student.getByRole('button', { name: ptBR.studentAccess.submitLogin }).click();
  await expect(student.getByRole('heading', { name: 'Oi, Téo!' })).toBeVisible();
  await studentDevice.close();
});
