import { ptBR } from '@clube/i18n';
import { expect, type Page, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

/** Unique suffix per test and device, so tests never collide in the shared database. */
const unique = (name: string, project: string) => `${name}-${project}-${Date.now()}`;

async function registerTeacher(page: Page, name: string, email: string) {
  await page.goto('/');
  await page.getByRole('button', { name: ptBR.home.teacherButton }).click();
  await page.getByRole('link', { name: ptBR.teacherLogin.register }).click();
  await page.getByLabel(ptBR.fields.name).fill(name);
  await page.getByLabel(ptBR.fields.email).fill(email);
  await page.getByLabel(ptBR.fields.password).fill('uma senha longa');
  await page.getByRole('button', { name: ptBR.teacherRegister.submit }).click();
}

test('a teacher creates an account, logs out and logs back in', async ({ page }, info) => {
  const email = `${unique('ana', info.project.name)}@test.local`;
  await registerTeacher(page, 'Ana', email);

  await expect(page.getByRole('heading', { name: 'Olá, Ana!' })).toBeVisible();
  await expect(page.getByLabel(ptBR.createSchool.name)).toBeVisible();

  await page.getByRole('button', { name: 'Conta: Prof. Ana' }).click();
  await page.getByRole('menuitem', { name: ptBR.common.logout }).click();
  await expect(page.getByText(ptBR.home.tagline)).toBeVisible();

  await page.getByRole('button', { name: ptBR.home.teacherButton }).click();
  await page.getByLabel(ptBR.fields.email).fill(email);
  await page.getByLabel(ptBR.fields.password).fill('senha errada');
  await page.getByRole('button', { name: ptBR.teacherLogin.submit }).click();
  await expect(page.getByRole('alert')).toHaveText(ptBR.errors.teacherCredentials);

  await page.getByLabel(ptBR.fields.password).fill('uma senha longa');
  await page.getByRole('button', { name: ptBR.teacherLogin.submit }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Ana!' })).toBeVisible();
});

test('a student joins a class with the invite code and comes back on another device', async ({
  page,
  browser,
  request,
}, info) => {
  // the teacher's school and class are created straight through the API (no screen for it yet)
  const teacher = await request.post(`${E2E_API_URL}/auth/teachers/register`, {
    data: { name: 'Renan', email: `${unique('renan', info.project.name)}@test.local`, password: 'uma senha longa' },
  });
  const token = (await teacher.json()).accessToken as string;
  const auth = { Authorization: `Bearer ${token}` };
  const school = await (
    await request.post(`${E2E_API_URL}/schools`, { headers: auth, data: { name: 'Escola' } })
  ).json();
  const classroom = await (
    await request.post(`${E2E_API_URL}/classrooms`, { headers: auth, data: { schoolId: school.id, name: 'Teoria 1' } })
  ).json();

  await page.goto('/');
  await page.getByRole('button', { name: ptBR.home.studentButton }).click();
  await page.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode.toLowerCase());
  await page.getByLabel(ptBR.fields.nickname).fill('Lia');
  await page.getByLabel(ptBR.fields.pin).fill('0427');
  await page.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();

  await expect(page.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();
  // a new student starts the trail at T1
  await expect(page.getByRole('region', { name: /Trilha/ })).toContainText('T1 · O som');

  // another device: a fresh browser, nothing saved
  const otherDevice = await browser.newContext();
  const other = await otherDevice.newPage();
  await other.goto('/student/access');
  await other.getByRole('radio', { name: ptBR.studentAccess.returning }).click();
  await other.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
  await other.getByLabel(ptBR.fields.nickname).fill('lia');
  await other.getByLabel(ptBR.fields.pin).fill('0427');
  await other.getByRole('button', { name: ptBR.studentAccess.submitLogin }).click();
  await expect(other.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();
  await otherDevice.close();
});

test('the teacher sees the classroom and its invite code', async ({ page, request }, info) => {
  const email = `${unique('caio', info.project.name)}@test.local`;
  const teacher = await request.post(`${E2E_API_URL}/auth/teachers/register`, {
    data: { name: 'Caio', email, password: 'uma senha longa' },
  });
  const auth = { Authorization: `Bearer ${(await teacher.json()).accessToken}` };
  const school = await (
    await request.post(`${E2E_API_URL}/schools`, { headers: auth, data: { name: 'Escola' } })
  ).json();
  const classroom = await (
    await request.post(`${E2E_API_URL}/classrooms`, {
      headers: auth,
      data: { schoolId: school.id, name: 'Harmonia 2' },
    })
  ).json();

  await page.goto('/teacher/login');
  await page.getByLabel(ptBR.fields.email).fill(email);
  await page.getByLabel(ptBR.fields.password).fill('uma senha longa');
  await page.getByRole('button', { name: ptBR.teacherLogin.submit }).click();

  await expect(page.getByText('Harmonia 2')).toBeVisible();
  await expect(page.getByText(`Código: ${classroom.inviteCode}`)).toBeVisible();
});
