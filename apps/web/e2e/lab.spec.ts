import { mkdirSync } from 'node:fs';
import { type Page, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

/** Photos for the PR, out of git (docs/telas/ is ignored): `LAB_PHOTOS=1 pnpm exec playwright test lab`. */
const PHOTOS = process.env.LAB_PHOTOS ? '../../docs/telas/laboratorio-2a' : undefined;

/** A teacher and a student of theirs, and the page opened as one of them. */
async function enter(page: Page, kind: 'student' | 'teacher') {
  const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const post = async (path: string, data: object, token?: string) =>
    (
      await page.request.post(`${E2E_API_URL}${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        data,
      })
    ).json();
  const teacher = { name: 'Ana', email: `lab-${unique}@test.local`, password: 'uma senha longa' };
  let auth = await post('/auth/teachers/register', teacher);
  if (kind === 'student') {
    const school = await post('/schools', { name: 'Escola' }, auth.accessToken);
    const classroom = await post('/classrooms', { schoolId: school.id, name: 'Teoria 1' }, auth.accessToken);
    auth = await post('/auth/students/join', { inviteCode: classroom.inviteCode, nickname: 'Bia', pin: '4821' });
  }
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('clube.session', s), JSON.stringify(auth));
}

const key = (page: Page, name: string) => page.getByRole('button', { name: `Tecla ${name}`, exact: true });
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('the Laboratório', () => {
  test('the student comes from the start screen, and what they build is on the keys and on the staff', async ({
    page,
  }) => {
    await enter(page, 'student');
    await page.goto('/student');
    await page.getByRole('link', { name: /^Laboratório musical/ }).click();
    await expect(page).toHaveURL(/\/lab\/keyboard$/);
    await expect(page.getByRole('heading', { name: 'Laboratório musical', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ouvir juntas' })).toBeDisabled();

    await key(page, 'Mi').click();
    await key(page, 'Dó♯').click();
    await expect(page.getByRole('status').first()).toHaveText('2 de 6 notas marcadas');
    await expect(page.getByRole('img', { name: 'Pauta com clave de sol: Dó♯, Mi' })).toBeVisible();
    await page.getByRole('radio', { name: '♭ bemol' }).click();
    await expect(page.getByRole('img', { name: 'Pauta com clave de sol: Ré♭, Mi' })).toBeVisible();
    await expect(key(page, 'Ré♭')).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Limpar e começar de novo' }).click();
    await expect(page.getByRole('img', { name: 'Pauta com clave de sol, vazia' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Limpar e começar de novo' })).toBeDisabled();
    await page.getByRole('link', { name: 'Voltar' }).click();
    await expect(page).toHaveURL(/\/student$/);
  });

  test('the whole keyboard is in view, nothing scrolls sideways and the buttons are as big as a finger', async ({
    page,
  }, info) => {
    await enter(page, 'student');
    const sizes =
      info.project.name === 'desktop' ? [[1280, 800]] : info.project.name === 'phone' ? [[390, 844]] : [[360, 800]];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width: width!, height: height! });
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await page.goto('/lab');
        await expect(page.getByRole('img', { name: /vazia$/ }).locator('svg')).toBeVisible();
        const shoot = async (name: string) => {
          if (!PHOTOS) return;
          mkdirSync(PHOTOS, { recursive: true });
          await page.screenshot({
            path: `${PHOTOS}/${width}-${colorScheme}-${name}.png`,
            fullPage: true,
            animations: 'disabled',
          });
        };
        await shoot('vazio');
        // the widest it gets: six notes with their names, black keys too
        for (const name of ['Dó♯', 'Ré', 'Ré♯', 'Fá♯', 'Sol♯', 'Lá♯']) await key(page, name).click();
        await expect(page.getByRole('img', { name: /Lá♯$/ }).locator('svg')).toBeVisible();
        expect(await overflow(page)).toBe(0);
        const keyboard = page.getByRole('group', { name: /^Teclado/ }).first();
        expect(await keyboard.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        const white = (await key(page, 'Dó').boundingBox())!;
        if (width === 360) expect(white.width).toBeCloseTo(40, 0);
        if (width === 1280) expect(white.width).toBeCloseTo(64, 0);
        // the white and the black keys are the only ones under 48px
        for (const button of await page.locator('[data-lab-frame]').getByRole('button').all()) {
          if ((await button.getAttribute('data-midi')) !== null) continue;
          expect((await button.boundingBox())!.height, await button.innerText()).toBeGreaterThanOrEqual(48);
        }
        // no text of the screen under 16px
        const small = await page.locator('[data-lab-frame]').evaluate((frame) =>
          [...frame.querySelectorAll<HTMLElement>('*')]
            .filter(
              (el) => !el.closest('svg') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()),
            )
            .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
            .map((el) => el.innerText),
        );
        expect(small).toEqual([]);
        await shoot('seis-notas');
        await page.getByRole('button', { name: 'Um acorde' }).click();
        await expect(page.getByRole('img', { name: 'Pauta com clave de sol: Dó, Mi, Sol' })).toBeVisible();
        await shoot('um-acorde');
      }
    }
  });

  test('the teacher comes from the menu', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the side menu is for wide screens');
    await enter(page, 'teacher');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/teacher');
    await page
      .getByRole('navigation', { name: 'Menu do professor' })
      .getByRole('link', { name: 'Laboratório' })
      .click();
    await expect(page.getByRole('heading', { name: 'Laboratório musical', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Espalhadas' }).click();
    await expect(page.getByRole('img', { name: 'Pauta com clave de sol: Dó, Sol, Dó' })).toBeVisible();
    expect(await overflow(page)).toBe(0);
    if (PHOTOS)
      await page.screenshot({ path: `${PHOTOS}/1280-light-professor.png`, fullPage: true, animations: 'disabled' });
  });

  test('exploring sends nothing to the API', async ({ page }) => {
    await enter(page, 'student');
    await page.goto('/lab');
    await expect(page.getByRole('img', { name: /vazia$/ }).locator('svg')).toBeVisible();
    const sent: string[] = [];
    page.on('request', (r) => r.url().startsWith(E2E_API_URL) && sent.push(`${r.method()} ${r.url()}`));
    await page.getByRole('button', { name: 'Um acorde' }).click();
    await page.getByRole('button', { name: 'Uma a uma' }).click();
    await key(page, 'Lá').click();
    await page.getByRole('button', { name: 'Ouvir juntas' }).click();
    await page.getByRole('button', { name: 'Limpar e começar de novo' }).click();
    expect(sent).toEqual([]);
  });
});
