import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

const C = ptBR.classrooms;
const NAMES = ['Musicalização A', 'Teoria 1', 'Coral infantil'];

test.beforeEach(async ({ page, request }, info) => {
  const email = `classes-${info.project.name}-${info.testId.slice(-6)}-${Date.now()}@test.local`;
  const post = async (path: string, data: object, token?: string) =>
    (
      await request.post(`${E2E_API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, data })
    ).json();
  const auth = await post('/auth/teachers/register', { name: 'Ana', email, password: 'uma senha longa' });
  const school = await post('/schools', { name: 'Escola' }, auth.accessToken);
  for (const name of NAMES) await post('/classrooms', { schoolId: school.id, name }, auth.accessToken);
  if (info.project.name === 'phone') await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('clube.session', s), JSON.stringify(auth));
  await page.goto('/teacher/classrooms');
  await expect(page.getByText('3 turmas', { exact: true })).toBeVisible();
});

test('wide screen: a table, newest first, that sorts by its headers', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'phones show cards');
  const names = page.getByRole('rowheader');
  await expect(names).toHaveText([...NAMES].reverse());
  await page.getByRole('button', { name: C.columnName }).click();
  await expect(names).toHaveText(['Coral infantil', 'Musicalização A', 'Teoria 1']);
  await expect(page.getByRole('columnheader', { name: C.columnName })).toHaveAttribute('aria-sort', 'ascending');
  expect((await page.getByRole('row').nth(1).boundingBox())!.height).toBeGreaterThanOrEqual(64);

  // between the phone and the wide screen, nothing is cut
  for (const width of [701, 769, 961, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    const cut = await table.evaluate((t) => t.parentElement!.scrollWidth - t.parentElement!.clientWidth);
    expect(cut, `table at ${width}px`).toBeLessThanOrEqual(0);
  }

  // the empty part of the row leads to the class too
  await page.getByRole('cell', { name: C.noTask }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Coral infantil' })).toBeVisible();
});

test('phone: each class is a card, with the copy button right after the code', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', 'wide screens show a table');
  await expect(page.getByRole('table')).toHaveCount(0);
  const cards = page.getByRole('list', { name: C.title }).getByRole('listitem');
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText('Coral infantil');
  const copy = cards.first().getByRole('button', { name: /^Copiar o código/ });
  const code = (await copy.getAttribute('aria-label'))!.slice(-6);
  const codeBox = (await cards.first().getByText(code, { exact: true }).boundingBox())!;
  const copyBox = (await copy.boundingBox())!;
  expect(Math.min(copyBox.width, copyBox.height)).toBeGreaterThanOrEqual(44);
  expect(copyBox.x).toBeGreaterThan(codeBox.x + codeBox.width);
  expect(Math.abs(copyBox.y + copyBox.height / 2 - (codeBox.y + codeBox.height / 2))).toBeLessThan(6);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});

test('search, clear, copy the code, and open', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const search = page.getByRole('searchbox', { name: C.search });
  await search.fill('musicalizacao');
  await expect(page.getByText('1 turma', { exact: true })).toBeVisible();

  const copy = page.getByRole('button', { name: /^Copiar o código/ });
  const code = (await copy.getAttribute('aria-label'))!.slice(-6);
  await copy.click();
  await expect(page.getByText(C.copied, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
  await expect(page).toHaveURL(/\/teacher\/classrooms$/); // copying does not open the class
  await expect(page.getByText(C.copied, { exact: true })).toHaveCount(0, { timeout: 4000 });

  await search.fill('piano');
  await expect(page.getByText(C.notFound)).toBeVisible();
  await page.getByRole('button', { name: ptBR.search.clear }).click();
  await expect(page.getByText('3 turmas', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Teoria 1', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Teoria 1' })).toBeVisible();
});

test('fluid layout: from the menu to the edge of the screen; only texts and forms have a limit', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'one project is enough: it goes through the widths');
  for (const [width, menu, side] of [
    [390, 0, 16],
    [768, 0, 24],
    [1280, 72, 32],
    [1920, 72, 48],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    const list = width <= 700 ? page.getByRole('list', { name: C.title }) : page.getByRole('table');
    const box = (await list.boundingBox())!;
    expect(Math.abs(box.x - (menu + side)), `left at ${width}px`).toBeLessThanOrEqual(2);
    expect(Math.abs(width - side - (box.x + box.width)), `right at ${width}px`).toBeLessThanOrEqual(2);
  }
  await page.getByRole('link', { name: ptBR.teacherHome.newClassroom }).click();
  const field = (await page.getByLabel(ptBR.createClassroom.name).boundingBox())!;
  expect(field.width).toBeLessThan(800);
  expect(field.x).toBeLessThan(200); // at the left, not centered
});
