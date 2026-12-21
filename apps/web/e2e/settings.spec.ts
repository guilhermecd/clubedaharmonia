import { ptBR } from '@clube/i18n';
import { type Page, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';
import { answerOnScreen, trackRounds } from './support/trial';

const S = ptBR.settings;
const tema = (page: Page) => page.evaluate(() => document.documentElement.getAttribute('data-tema'));
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe('Configurações', () => {
  let teacher = '';
  let classroom: { id: string; inviteCode: string };

  test.beforeEach(async ({ page, request }, info) => {
    const email = `st-${info.project.name}-${info.testId.slice(-6)}-${Date.now()}@test.local`;
    const post = async (path: string, data: object) =>
      (
        await request.post(`${E2E_API_URL}${path}`, {
          headers: teacher ? { Authorization: `Bearer ${teacher}` } : {},
          data,
        })
      ).json();
    teacher = '';
    teacher = (await post('/auth/teachers/register', { name: 'Bia', email, password: 'uma senha longa' })).accessToken;
    const school = await post('/schools', { name: 'Escola' });
    classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' });

    await page.goto('/student/access');
    await page.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
    await page.getByLabel(ptBR.fields.nickname).fill('Lia');
    await page.getByLabel(ptBR.fields.pin).fill('1234');
    await page.getByRole('button', { name: ptBR.studentAccess.submitJoin }).click();
    await expect(page.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();
  });

  test('the theme is valid at once, survives a reload without a flash, and comes with the account', async ({
    page,
    browser,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const light = await background(page);
    const gear = page.getByRole('link', { name: S.title });
    const box = (await gear.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
    await gear.click();
    await expect(page.getByRole('radio', { name: S.appearance.auto })).toBeChecked();

    // Automático follows the device
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await background(page);
    expect(dark).not.toBe(light);
    await page.getByRole('radio', { name: S.appearance.light }).click();
    expect(await background(page)).toBe(light);

    await page.emulateMedia({ colorScheme: 'light' });
    const saved = page.waitForResponse((r) => r.url().endsWith('/users/me/settings') && r.ok());
    await page.getByRole('radio', { name: S.appearance.dark }).click();
    expect(await background(page)).toBe(dark);
    await saved;

    // reload with the app's code blocked: the theme is already right before it runs
    await page.route('**/*.js', (route) => route.abort());
    await page.reload();
    expect(await tema(page)).toBe('escuro');
    expect(await background(page)).toBe(dark);
    await page.unroute('**/*.js');
    await page.reload();
    await expect(page.getByRole('radio', { name: S.appearance.dark })).toBeChecked();

    // another device: the account brings the theme
    const other = await browser.newPage({ colorScheme: 'light' });
    await other.goto('/student/access');
    await other.getByRole('radio').nth(1).click();
    await other.getByLabel(ptBR.fields.inviteCode).fill(classroom.inviteCode);
    await other.getByLabel(ptBR.fields.nickname).fill('Lia');
    await other.getByLabel(ptBR.fields.pin).fill('1234');
    await other.locator('form button[type=submit]').click();
    await expect(other.getByRole('heading', { name: 'Oi, Lia!' })).toBeVisible();
    expect(await tema(other)).toBe('escuro');
    await other.close();
  });

  test('a change without internet waits, and goes to the account when it is back', async ({ page, context }) => {
    await page.getByRole('link', { name: S.title }).click();
    await context.setOffline(true);
    await page.getByRole('switch', { name: S.sound.label }).click();
    await expect(page.getByRole('status')).toContainText('vale só neste aparelho');
    const saved = page.waitForResponse((r) => r.url().endsWith('/users/me/settings') && r.ok());
    await context.setOffline(false);
    await saved;
    await expect(page.getByRole('status')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('switch', { name: S.sound.label })).not.toBeChecked();
  });

  test('with the sound off nothing plays, and Ouça e responda asks for it', async ({ page, request }) => {
    const unlock = await request.post(`${E2E_API_URL}/classrooms/${classroom.id}/trail/unlock`, {
      headers: { Authorization: `Bearer ${teacher}` },
      data: { substage: 'T3.4' },
    });
    expect(unlock.ok()).toBe(true);
    await page.getByRole('link', { name: S.title }).click();
    const saved = page.waitForResponse((r) => r.url().endsWith('/users/me/settings') && r.ok());
    await page.getByRole('switch', { name: S.sound.label }).click();
    await saved;

    const audio: string[] = [];
    page.on('request', (r) => r.url().includes('/audio/') && audio.push(r.url()));
    const round = trackRounds(page);
    await page.goto('/student/trail/part/T3.4/play');
    // any type of the 2.0 (some ask for "Pronto"): answered the way it asks
    await answerOnScreen(page, await round(), 0);
    await expect(page.getByRole('button', { name: ptBR.round.continue })).toBeVisible();
    // the gear is never inside a round
    await expect(page.getByRole('link', { name: S.title })).toHaveCount(0);
    await page.getByRole('button', { name: ptBR.round.listenNote }).click();
    const notice = page.getByRole('alert');
    await expect(notice).toContainText(S.sound.isOff);
    const noticeBox = (await notice.boundingBox())!;
    expect(noticeBox.x + noticeBox.width).toBeLessThanOrEqual(page.viewportSize()!.width);

    await page.goto('/student/trail/part/T1.1/play');
    await expect(page.getByRole('heading', { name: S.sound.needed })).toBeVisible();
    expect(audio).toEqual([]);
    await page.getByRole('button', { name: S.sound.turnOn }).click();
    await expect(page.getByRole('heading', { name: ptBR.volume.title })).toBeVisible();
    await page.getByRole('button', { name: ptBR.volume.yes }).click();
    await expect(page.getByRole('region', { name: 'Respostas' })).toBeVisible();
    await expect.poll(() => audio.length).toBeGreaterThan(0);
  });
});
