import { ptBR } from '@clube/i18n';
import { type Locator, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

const M = ptBR.teacherMenu;
const NAMES = [M.home, M.classrooms, M.assignments, M.trail, M.reports];

async function expectTapTargets(targets: Locator) {
  for (const target of await targets.all()) {
    const box = (await target.boundingBox())!;
    expect(Math.min(box.width, box.height), (await target.getAttribute('aria-label')) ?? '').toBeGreaterThanOrEqual(48);
  }
}

test.describe("the teacher's menu", () => {
  let classroom: { id: string };

  test.beforeEach(async ({ page, request }, info) => {
    const email = `menu-${info.project.name}-${info.testId.slice(-6)}-${Date.now()}@test.local`;
    const post = async (path: string, data: object, token?: string) =>
      (
        await request.post(`${E2E_API_URL}${path}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          data,
        })
      ).json();
    const auth = await post('/auth/teachers/register', { name: 'Ana', email, password: 'uma senha longa' });
    const school = await post('/schools', { name: 'Escola' }, auth.accessToken);
    classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, auth.accessToken);
    await page.goto('/');
    await page.evaluate((s) => localStorage.setItem('clube.session', s), JSON.stringify(auth));
    await page.goto(`/teacher/classrooms/${classroom.id}`);
    await expect(page.getByRole('heading', { name: 'Teoria 1', level: 1 })).toBeVisible();
  });

  test('wide screen: opens over the content with the mouse or the keyboard, and closes', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the side menu is for wide screens');
    const menu = page.getByRole('navigation', { name: M.label });
    const title = page.getByRole('heading', { level: 1 });
    const width = async () => Math.round((await menu.boundingBox())!.width);
    const label = menu.getByText(M.trail, { exact: true });
    expect(await width()).toBe(72);
    await expect(label).toHaveCSS('opacity', '0');
    await expect(page.getByRole('button', { name: M.open })).toBeHidden();
    await expectTapTargets(menu.getByRole('link'));
    const before = await title.boundingBox();

    await menu.hover();
    await expect.poll(width).toBe(240);
    await expect(label).toHaveCSS('opacity', '1');
    expect(await title.boundingBox()).toEqual(before);
    await expectTapTargets(menu.getByRole('link'));
    await page.mouse.move(900, 500);
    await expect.poll(width).toBe(72);

    // a click does not keep it open once the mouse leaves; the keyboard's focus does
    await menu.getByRole('link', { name: M.reports }).click();
    await expect(page).toHaveURL(/#weekly-report$/);
    await page.mouse.move(900, 500);
    await expect.poll(width).toBe(72);
    await page.keyboard.press('Shift+Tab');
    await expect.poll(width).toBe(240);

    // it stays in place while the page scrolls
    await page.mouse.wheel(0, 2000);
    expect((await menu.boundingBox())!.y).toBe(0);
  });

  test('phone: the drawer opens from the button and closes in four ways', async ({ page }, info) => {
    test.skip(info.project.name === 'desktop', 'the drawer is for phones');
    if (info.project.name === 'phone') await page.setViewportSize({ width: 390, height: 844 });
    const open = page.getByRole('button', { name: M.open });
    const drawer = page.getByRole('dialog', { name: M.label });
    await expect(page.getByRole('navigation', { name: M.label })).toBeHidden();

    await open.click();
    await expect(drawer.getByRole('listitem')).toHaveText(NAMES);
    await expectTapTargets(drawer.getByRole('link'));
    await expectTapTargets(page.getByRole('button', { name: M.close }));
    await page.getByRole('button', { name: M.close }).click();
    await expect(drawer).toHaveCount(0);
    await expect(open).toBeFocused();

    await open.click();
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);

    await open.click();
    await page.touchscreen.tap(page.viewportSize()!.width - 10, 400);
    await expect(drawer).toHaveCount(0);

    await open.click();
    await drawer.getByRole('link', { name: M.trail }).click();
    await expect(page).toHaveURL(new RegExp(`/teacher/classrooms/${classroom.id}/trail$`));
    await expect(drawer).toHaveCount(0);

    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sideways).toBeLessThanOrEqual(0);
  });

  test('the account: both options fit the finger, inside the screen', async ({ page }) => {
    const account = page.getByRole('button', { name: 'Conta: Prof. Ana' });
    await expectTapTargets(account);
    await account.click();
    await expectTapTargets(page.getByRole('menuitem'));
    const box = (await page.getByRole('menu').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.getByRole('menuitem', { name: ptBR.settings.title }).click();
    await expect(page).toHaveURL(/\/settings$/);
  });
});
