import { mkdirSync } from 'node:fs';
import { type Page, expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config';

/** Photos for the PR, out of git (docs/telas/ is ignored): `LAB_PHOTOS=1 pnpm exec playwright test lab`. */
const PHOTOS = process.env.LAB_PHOTOS ? '../../docs/telas/laboratorio-2b' : undefined;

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

  const sizeOf = (project: string) =>
    project === 'desktop'
      ? { width: 1280, height: 800 }
      : project === 'phone'
        ? { width: 390, height: 844 }
        : { width: 360, height: 800 };
  /** The drawing of this staff is on the screen, not the one before. */
  const drawn = (page: Page, notes: string) =>
    expect(page.getByRole('img', { name: `Pauta com clave de sol: ${notes}` }).locator('svg')).toBeVisible();
  const shoot = async (page: Page, name: string) => {
    if (!PHOTOS) return;
    mkdirSync(PHOTOS, { recursive: true });
    await page.screenshot({ path: `${PHOTOS}/${name}.png`, fullPage: true, animations: 'disabled' });
  };
  /** What does not fit: a name or a degree past its key, a word of the staff on another, a small text or button. */
  const problems = (page: Page) =>
    page.evaluate(() => {
      const found: string[] = [];
      const html = document.documentElement;
      if (html.scrollWidth > html.clientWidth) found.push('the page scrolls sideways');
      const frame = document.querySelector('[data-lab-frame]')!;
      for (const key of frame.querySelectorAll<HTMLElement>('[data-midi]')) {
        const box = key.getBoundingClientRect();
        for (const text of key.querySelectorAll('span')) {
          const range = document.createRange();
          range.selectNodeContents(text);
          const { left, right, width } = range.getBoundingClientRect();
          // the line between two keys is 1px
          if (width > 0 && (left < box.left + 1 || right > box.right - 1))
            found.push(`${text.textContent} in a key of ${box.width.toFixed(1)}px takes ${width.toFixed(1)}px`);
        }
      }
      for (const svg of frame.querySelectorAll('[role=img] svg')) {
        const all = svg.getBoundingClientRect();
        const words = [...svg.querySelectorAll('text[font-weight="700"]')].map((el) => ({
          text: el.textContent,
          box: el.getBoundingClientRect(),
          size: (Number(el.getAttribute('font-size')) * all.width) / (svg as SVGSVGElement).viewBox.baseVal.width,
        }));
        for (const word of words) {
          if (word.size < 15.99) found.push(`${word.text} has ${word.size.toFixed(1)}px`);
          if (word.box.left < all.left || word.box.right > all.right) found.push(`${word.text} is cut`);
          for (const other of words) {
            const sameLine = Math.abs(other.box.bottom - word.box.bottom) < 2;
            if (sameLine && other.box.left > word.box.left && other.box.left <= word.box.right)
              found.push(`${word.text} touches ${other.text}`);
          }
        }
      }
      for (const button of document.querySelectorAll<HTMLElement>(
        'main button, [data-lab-frame] button, [role=radio]',
      )) {
        if (button.dataset.midi) continue;
        if (button.getBoundingClientRect().height < 48) found.push(`${button.innerText} is under 48px`);
        if (button.scrollWidth > button.clientWidth) found.push(`${button.innerText} does not fit its button`);
      }
      for (const el of document.querySelectorAll<HTMLElement>('[data-lab-frame] *')) {
        const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        if (
          text &&
          !el.closest('svg') &&
          !el.classList.contains('sr-only') &&
          parseFloat(getComputedStyle(el).fontSize) < 16
        )
          found.push(`${el.innerText} under 16px`);
      }
      return [...new Set(found)];
    });
  const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
  const choose = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`Escalas fits the screen, ${colorScheme}`, async ({ page }, info) => {
      await enter(page, 'student');
      const size = sizeOf(info.project.name);
      const at = `${size.width}-${colorScheme}`;
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme });
      await page.goto('/lab/scales');
      await drawn(page, 'Dó, Ré, Mi, Fá, Sol, Lá, Si, Dó');
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-escalas-do-maior`);
      // the fullest keys: nine white ones, a degree and a name with a sign on each
      await press(page, 'Fá');
      await press(page, '♯ Sustenido');
      await drawn(page, 'Fá♯, Sol♯, Lá♯, Si, Dó♯, Ré♯, Mi♯, Fá♯');
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-escalas-fa-sustenido-maior`);
      await press(page, 'Lá');
      await press(page, 'Menor natural');
      await press(page, '♯ Sustenido');
      await press(page, 'Menor harmônica');
      await drawn(page, 'Lá♯, Si♯, Dó♯, Ré♯, Mi♯, Fá♯, Sol dobrado sustenido, Lá♯');
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-escalas-pior-caso`);
      await press(page, 'Ré');
      await press(page, '♮ Bequadro');
      await choose(page, 'Modos gregos');
      await press(page, 'Dórico');
      await drawn(page, 'Ré, Mi, Fá, Sol, Lá, Si, Dó, Ré');
      await shoot(page, `${at}-escalas-re-dorico`);
      await press(page, 'Lócrio');
      await page.getByRole('button', { name: 'Ré♭ lócrio, grafia menos usual' }).click();
      await expect(page.getByText(/^Ré♭ lócrio teria/)).toBeVisible();
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-escalas-menos-usual`);
    });

    test(`Intervalos fits the screen, ${colorScheme}`, async ({ page }, info) => {
      await enter(page, 'student');
      const size = sizeOf(info.project.name);
      const at = `${size.width}-${colorScheme}`;
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme });
      await page.goto('/lab/intervals');
      await drawn(page, 'Dó, Mi');
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-intervalos-3M`);
      await choose(page, 'Aum. e dim.');
      await press(page, '2ª diminuta, Ré dobrado bemol');
      await drawn(page, 'Dó, Ré dobrado bemol');
      await expect(page.locator('[data-midi="60"] [data-key-degrees] span')).toHaveText(['1', '2']);
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-intervalos-2d`);

      // Ré♭ and Ré share their place: the second one needs its bequadro (Bravura, U+E261)
      await page.getByRole('button', { name: /^Uníssono aumentado/ }).click();
      await press(page, 'Ré');
      await press(page, '♭ Bemol');
      await drawn(page, 'Ré♭, Ré');
      await expect(page.locator('[data-lab-frame] svg text', { hasText: '\uE261' })).toHaveCount(1);
      await shoot(page, `${at}-intervalos-1A`);
      await press(page, '♮ Bequadro');
      await choose(page, 'Compostos');
      await press(page, 'Si');
      await press(page, '15ª justa, Si');
      await drawn(page, 'Si, Si');
      expect(await problems(page)).toEqual([]);
      await shoot(page, `${at}-intervalos-15J`);
    });
  }

  test('every scale fits its keys and its staff', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-360', 'the narrowest screen');
    test.setTimeout(120_000);
    await enter(page, 'student');
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/lab/scales');
    const found: string[] = [];
    const NAMES = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'];
    const SIGNS = ['♯ Sustenido', '♮ Bequadro', '♭ Bemol'];
    let scales = 0;
    for (const [family, types] of Object.entries({
      'Maior e menores': ['Maior', 'Menor natural', 'Menor harmônica', 'Menor melódica'],
      'Modos gregos': ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio'],
    })) {
      await choose(page, family);
      for (const type of types) {
        await press(page, 'Lá');
        await press(page, '♮ Bequadro');
        await press(page, type);
        for (const name of NAMES) {
          await press(page, name);
          for (const sign of SIGNS) {
            const button = page.getByRole('button', { name: sign, exact: true });
            if ((await button.count()) === 0) continue;
            await button.click();
            // the staff is drawn a moment after the tap
            await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0))));
            scales++;
            for (const problem of await problems(page)) found.push(`${name} ${sign} ${type}: ${problem}`);
          }
        }
      }
    }
    expect(found).toEqual([]);
    expect(scales).toBe(165);
  });

  test('every interval fits its keys and its list, from every note', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-360', 'the narrowest screen');
    test.setTimeout(120_000);
    await enter(page, 'student');
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/lab/intervals');
    await drawn(page, 'Dó, Mi');
    const { found, seen } = await page.evaluate(async () => {
      const found = new Set<string>();
      let seen = 0;
      const buttons = () => [
        ...document.querySelectorAll<HTMLButtonElement>('[data-lab-frame] button:not([data-midi])'),
      ];
      const tap = async (button: HTMLButtonElement | undefined) => {
        button?.click();
        await new Promise((done) => setTimeout(done, 0));
      };
      const named = (text: string) => buttons().find((b) => b.textContent === text);
      const check = (title: string) => {
        seen++;
        for (const box of document.querySelectorAll('[data-lab-frame] [data-midi], [data-lab-frame] section')) {
          const { left, right } = box.getBoundingClientRect();
          for (const text of box.querySelectorAll('span, h2, p')) {
            const range = document.createRange();
            range.selectNodeContents(text);
            const at = range.getBoundingClientRect();
            if (text.className !== 'sr-only' && at.width > 0 && (at.left < left + 1 || at.right > right - 1))
              found.add(`${title}: ${text.textContent} (${at.width.toFixed(1)}px of ${(right - left).toFixed(1)}px)`);
          }
        }
      };
      for (const list of ['Principais', 'Aum. e dim.', 'Compostos']) {
        await tap(named(list));
        const count = buttons().filter((b) => b.textContent && /^\d+[JMmAd]/.test(b.textContent)).length;
        for (let i = 0; i < count; i++) {
          const option = () => buttons().filter((b) => /^\d+[JMmAd]/.test(b.textContent ?? ''))[i]!;
          // from a note every interval of the list can be written from
          for (const name of ['Sol', '♮ Bequadro']) await tap(named(name));
          await tap(option());
          for (const letter of ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si']) {
            await tap(named(letter));
            for (const sign of ['♯ Sustenido', '♮ Bequadro', '♭ Bemol']) {
              const button = named(sign);
              if (!button || button.disabled) continue;
              await tap(button);
              check(`${letter} ${sign} ${option().textContent}`);
            }
          }
        }
      }
      return { found: [...found], seen };
    });
    expect(found).toEqual([]);
    // 44 buttons (two intervals are in two lists), 21 notes, less the ones that need three signs
    expect(seen).toBeGreaterThan(44 * 21 - 60);
  });

  for (const who of ['student', 'teacher'] as const) {
    test(`on a computer, what a class looks at needs no scrolling: ${who}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop');
      await enter(page, who);
      await page.setViewportSize({ width: 1280, height: 800 });
      /** Title, tabs, what was built, its staff, every key and the two ways to listen, whole on the screen. */
      const allInView = async (notes: string, ...more: string[]) => {
        await drawn(page, notes);
        expect.soft(await problems(page), notes).toEqual([]);
        const out = await page.evaluate((names) => {
          const buttons = [...document.querySelectorAll('button')];
          const named = (name: string) => buttons.find((b) => b.textContent === name);
          const parts: [string, Element | null | undefined][] = [
            ['title', document.querySelector('h1')],
            ['tabs', document.querySelector('[role=radiogroup]')],
            ['result', document.querySelector('[data-lab-frame] section')],
            ['staff', document.querySelector('[data-lab-frame] [role=img] svg')],
            ...[...document.querySelectorAll('[data-midi]')].map((k): [string, Element] => ['key', k]),
            ...names.map((name): [string, Element | undefined] => [name, named(name)]),
          ];
          return parts.flatMap(([name, part]) => {
            const box = part?.getBoundingClientRect();
            return box && box.height > 0 && box.top >= 0 && box.bottom <= innerHeight && scrollY === 0
              ? []
              : [`${name}: ${box ? `${Math.round(box.top)} to ${Math.round(box.bottom)}` : 'missing'}`];
          });
        }, more);
        expect.soft(out, notes).toEqual([]);
      };

      await page.goto('/lab/keyboard');
      await press(page, 'Um acorde');
      await allInView('Dó, Mi, Sol', 'Ouvir juntas', 'Uma a uma');

      await choose(page, 'Escalas');
      await press(page, 'Lá');
      await press(page, 'Menor harmônica');
      await press(page, '♯ Sustenido');
      await allInView('Lá♯, Si♯, Dó♯, Ré♯, Mi♯, Fá♯, Sol dobrado sustenido, Lá♯', 'Subir', 'Descer');
      await press(page, '♮ Bequadro');
      await press(page, 'Ré');
      await choose(page, 'Modos gregos');
      await press(page, 'Dórico');
      await allInView('Ré, Mi, Fá, Sol, Lá, Si, Dó, Ré', 'Subir', 'Descer', 'Comparar com Dó maior');
      await press(page, 'Lócrio');
      await allInView('Ré, Mi♭, Fá, Sol, Lá♭, Si♭, Dó, Ré', 'Subir', 'Descer');

      await choose(page, 'Intervalos');
      await choose(page, 'Compostos');
      await press(page, 'Si');
      await press(page, '15ª justa, Si');
      await allInView('Si, Si', 'Ouvir juntas', 'Uma a uma');
    });
  }

  test('the Tab key goes through the screen in the order of the eyes', async ({ page }, info) => {
    await enter(page, 'student');
    await page.goto('/lab/scales');
    await drawn(page, 'Dó, Ré, Mi, Fá, Sol, Lá, Si, Dó');
    const next = async () => {
      await page.keyboard.press('Tab');
      return page.evaluate(() => {
        const at = document.activeElement!;
        return at.getAttribute('aria-label') ?? at.textContent;
      });
    };
    await page.getByRole('radio', { name: 'Intervalos' }).focus();
    const seen: (string | null)[] = [];
    for (let i = 0; i < 20 && seen.at(-1) !== 'Limpar e começar de novo' && !seen.includes('Ré'); i++)
      seen.push(await next());
    const first = (name: RegExp) => seen.findIndex((text) => name.test(text ?? ''));
    const order =
      info.project.name === 'desktop'
        ? [/^Subir$/, /^Descer$/, /^Tecla |grau/]
        : [/^Tecla |grau/, /^Subir$/, /^Descer$/];
    const places = order.map(first);
    expect(places[0]).toBe(0);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    // the choices come last, in both
    expect(seen.length - 1).toBeGreaterThan(places.at(-1)!);
  });

  test('four tabs fit a phone: the one of the chords comes in delivery 3', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-360');
    await enter(page, 'student');
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/lab/scales');
    const tabs = page.getByRole('radiogroup', { name: 'Partes do laboratório' });
    const fits = await tabs.evaluate((group) => {
      const last = group.lastElementChild as HTMLElement;
      const chords = last.cloneNode(true) as HTMLElement;
      chords.textContent = 'Acordes';
      group.append(chords);
      return (
        group.scrollWidth <= group.clientWidth &&
        [...group.children].every(
          (tab) => tab.scrollWidth <= tab.clientWidth && getComputedStyle(tab).fontSize === '16px',
        )
      );
    });
    expect(fits).toBe(true);
  });

  test('past the octave the keyboard is dragged, and goes by itself to the note sounding', async ({ page }, info) => {
    await enter(page, 'student');
    await page.setViewportSize(sizeOf(info.project.name));
    await page.goto('/lab/intervals');
    await choose(page, 'Compostos');
    await press(page, '15ª justa, Dó');
    const keyboard = page.getByRole('group', { name: /^Teclado/ }).first();
    const inView = (midi: number) =>
      keyboard.evaluate((box, key) => {
        const at = box.querySelector(`[data-midi="${key}"]`)!.getBoundingClientRect();
        const shown = box.getBoundingClientRect();
        return at.left >= shown.left - 1 && at.right <= shown.right + 1;
      }, midi);
    expect(await inView(60)).toBe(true);
    if (info.project.name === 'desktop') {
      // all of it in view: nothing to drag
      expect(await inView(84)).toBe(true);
      return;
    }
    expect((await page.locator('[data-midi="60"]').boundingBox())!.width).toBeCloseTo(44, 0);
    expect(await inView(84)).toBe(false);
    await expect(page.getByText(/arraste o teclado/)).toBeVisible();
    await page.getByRole('button', { name: 'Uma a uma' }).click();
    await expect.poll(() => inView(84)).toBe(true);
    await page.getByRole('button', { name: 'Uma a uma' }).click();
    await expect.poll(() => inView(60)).toBe(true);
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
