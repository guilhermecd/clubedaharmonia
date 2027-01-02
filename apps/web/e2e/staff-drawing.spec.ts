import { fileURLToPath } from 'node:url';
import { type Locator, type Page, expect, test } from '@playwright/test';
import { build } from 'vite';
import { LAB_CASES, OUTER, OUTER_CHORDS, SIGNS, SIGN_CASES, SIGN_PHOTOS, STAFF_CASES } from './support/staff-cases';
import type { StaffCase } from './support/staff-page';
import reference from './support/staff-reference.json' with { type: 'json' };

/** The real `Staff` of the app, alone on a page. */
let script = '';
test.beforeAll(async () => {
  const entry = fileURLToPath(new URL('./support/staff-page.tsx', import.meta.url));
  const built = await build({
    root: fileURLToPath(new URL('..', import.meta.url)),
    logLevel: 'error',
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { write: false, minify: false, lib: { entry, formats: ['iife'], name: 'staffPage' } },
  });
  const [output] = Array.isArray(built) ? built : [built];
  script = 'output' in output! ? output.output[0].code : '';
});

/** How many pixels change between two photos of the same size. */
const changedPixels = (page: Page, photos: Buffer[]) =>
  page.evaluate(
    async (sources) => {
      const [a, b] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image();
          image.src = `data:image/png;base64,${source}`;
          await image.decode();
          const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
          canvas.drawImage(image, 0, 0);
          return canvas.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      let changed = 0;
      for (let i = 0; i < a!.length; i += 4) if (Math.abs(a![i]! - b![i]!) > 60) changed++;
      return changed;
    },
    photos.map((photo) => photo.toString('base64')),
  );

const ready = async (page: Page) => {
  await page.goto('/');
  await page.addScriptTag({ content: script });
};
/** Draws a case and waits for every staff of it. */
async function draw(page: Page, clef: 'treble' | 'bass', staffCase: StaffCase): Promise<Locator> {
  await page.evaluate(([c, one]) => window.showStaves(c, one), [clef, staffCase] as const);
  const staves = page.locator('[data-steps]');
  await expect(staves.locator('svg')).toHaveCount(staffCase.staves.length);
  return staves;
}

/**
 * How far inside the part shown is the head nearest to its edge, in px, by the numbers of the drawing:
 * the same on every system, while a photo depends on how each one smooths an edge.
 */
const airAroundHeads = (svg: Locator) =>
  svg.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const past = Number(/inset\(-([\d.]+)px/.exec(getComputedStyle(el).clipPath)?.[1] ?? 0);
    const heads = [...el.querySelectorAll('.vf-notehead rect')].map((head) => head.getBoundingClientRect());
    return Math.min(...heads.flatMap((h) => [h.top - box.top + past, box.bottom + past - h.bottom]));
  });

/** Two photos of each staff take long: in parts, so none nears the time limit on a busy computer. */
const PART = 7;
const PARTS = (['treble', 'bass'] as const).flatMap((clef) => [
  ...Array.from({ length: Math.ceil(STAFF_CASES.length / PART) }, (_, i) => ({
    name: `${clef}, part ${i + 1}`,
    clef,
    cases: STAFF_CASES.slice(i * PART, (i + 1) * PART),
  })),
  { name: `${clef}, signs`, clef, cases: SIGN_PHOTOS },
]);

for (const { name, clef, cases } of [
  ...PARTS,
  { name: 'the Laboratório', clef: 'treble' as const, cases: LAB_CASES },
]) {
  test(`no staff cuts its clef or a note: ${name}`, async ({ page }, info) => {
    // the size of each staff is in the cases, not in the screen
    test.skip(info.project.name !== 'desktop');
    test.slow();
    await ready(page);
    const cut: string[] = [];
    for (const staffCase of cases) {
      for (const staff of await (await draw(page, clef, staffCase)).all()) {
        const svg = staff.locator('svg');
        const notes = `${staffCase.name}, notes ${await staff.getAttribute('data-steps')}`;
        expect(await airAroundHeads(svg), notes).toBeGreaterThanOrEqual(0.5);
        // as drawn, and then with whatever the edge of the drawing hides, above and below
        const box = (await staff.boundingBox())!;
        const clip = { x: box.x, y: box.y - 25, width: box.width, height: box.height + 50 };
        const shown = await page.screenshot({ clip, fullPage: true });
        await svg.evaluate((el) => (el.style.cssText += 'overflow:visible;clip-path:inset(-60px 0)'));
        const whole = await page.screenshot({ clip, fullPage: true });
        const pixels = await changedPixels(page, [shown, whole]);
        if (pixels > 0) cut.push(`${notes}: ${pixels}px`);
        // the box keeps the place of the whole drawing, so nothing on the screen goes over it
        const sizes = await svg.evaluate((el) => [el.getBoundingClientRect().height, el.parentElement!.clientHeight]);
        expect(Math.abs(sizes[0]! - sizes[1]!), staffCase.name).toBeLessThanOrEqual(1);
      }
    }
    expect(cut).toEqual([]);
  });
}

/**
 * What of each drawing goes past the part shown, in units of the drawing: every head and sign, measured
 * as the music font draws it (`getBBox` gives the line of text, not the glyph). Empty when all is shown.
 */
const glyphsCut = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.load('40px Bravura');
    const canvas = document.createElement('canvas').getContext('2d')!;
    const MEASURED_AT = 2000;
    // the drawing shows one pixel past each edge
    const EDGE_PX = 1;
    const cut: string[] = [];
    for (const drawn of document.querySelectorAll('[data-steps]')) {
      const svg = drawn.querySelector('svg')!;
      const { y: top, width, height } = svg.viewBox.baseVal;
      const pixelsPerUnit = svg.getBoundingClientRect().width / width;
      const glyphs = [...svg.querySelectorAll('.vf-stavenote text')];
      if (glyphs.length < 2) cut.push(`${drawn.getAttribute('data-steps')}: no sign drawn`);
      for (const glyph of glyphs) {
        // measured far bigger than it is drawn: Linux rounds the box of a glyph to whole pixels
        canvas.font = `${MEASURED_AT}px Bravura`;
        const box = canvas.measureText(glyph.textContent!);
        const scale = parseFloat(getComputedStyle(glyph).fontSize) / MEASURED_AT;
        const up = box.actualBoundingBoxAscent * scale;
        const down = box.actualBoundingBoxDescent * scale;
        const y = Number(glyph.getAttribute('y'));
        const past = Math.max(top - (y - up), y + down - (top + height));
        if (past * pixelsPerUnit > EDGE_PX) cut.push(`${drawn.getAttribute('data-steps')}: ${past.toFixed(2)}`);
      }
    }
    return cut;
  });

for (const clef of ['treble', 'bass'] as const) {
  test(`no staff cuts a sign (♯ ♭ ♮) over or under it: ${clef}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await ready(page);
    for (const staffCase of SIGN_CASES) {
      await draw(page, clef, staffCase);
      expect.soft(await glyphsCut(page), staffCase.name).toEqual([]);
    }
  });

  test(`no written bar cuts a sign (♯ ♭ ♮) over or under it: ${clef}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await ready(page);
    for (const sign of SIGNS) {
      const staves = [...OUTER, ...OUTER_CHORDS];
      await page.evaluate(([c, s, all]) => window.showBars(c, s, all), [clef, sign, staves] as const);
      await expect(page.locator('[data-steps] svg')).toHaveCount(staves.length);
      expect.soft(await glyphsCut(page), sign).toEqual([]);
    }
  });
}

/** Where a rest hangs or sits: the same lines in both clefs, whatever their notes. Steps over the bottom line. */
test('every rest is on its line, in the treble clef and in the bass clef', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await ready(page);
  const places = async (clef: 'treble' | 'bass') => {
    await page.evaluate((c) => window.showRests(c), clef);
    await expect(page.locator('[data-rest] svg')).toHaveCount(6);
    return page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-rest]')].map((bar) => {
        // VexFlow writes a glyph at the height of its line: the five lines are the first paths of the staff
        const lines = [...bar.querySelectorAll('.vf-stave path')].map((p) => (p as SVGPathElement).getBBox().y);
        const [top, next] = [...new Set(lines.map(Math.round))].sort((a, b) => a - b);
        const rest = [...bar.querySelectorAll('.vf-stavenote')].at(-1)!.querySelector('.vf-notehead text')!;
        const bottom = top! + 4 * (next! - top!);
        return [bar.dataset.rest, Math.round((2 * (bottom - Number(rest.getAttribute('y')))) / (next! - top!))];
      }),
    );
  };
  // the semibreve hangs from the 4th line; the others are at the middle one
  const right = [
    ['whole', 6],
    ['half', 4],
    ['quarter', 4],
    ['eighth', 4],
    ['sixteenth', 4],
    ['full', 6],
  ];
  expect.soft(await places('treble'), 'treble').toEqual(right);
  expect.soft(await places('bass'), 'bass').toEqual(right);
});

/**
 * The staves of T1 to T12 stay as they were before the Laboratório: what is shown and where each clef,
 * sign and head is, recorded from `main` at 90ad0ca (notes | view | places). VexFlow measures its font
 * in the browser, so a place may differ by less than half a unit from one system to another.
 */
test('without the options of the Laboratório, every staff is the one recorded', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  test.slow();
  await ready(page);
  const numbers = (text: string) =>
    text
      .split(/[ ,|]+/)
      .filter(Boolean)
      .map(Number);
  for (const clef of ['treble', 'bass'] as const) {
    for (const staffCase of STAFF_CASES) {
      const staves = await draw(page, clef, staffCase);
      const drawn = await staves.evaluateAll((all) =>
        all.map((staff) => {
          const svg = staff.querySelector('svg')!;
          const places = [...svg.querySelectorAll('text')].map((t) => `${t.getAttribute('x')},${t.getAttribute('y')}`);
          return [staff.getAttribute('data-steps'), svg.getAttribute('viewBox'), places.join(' ')].join(' | ');
        }),
      );
      const recorded = (reference as Record<string, string[]>)[`${clef}, ${staffCase.name}`]!;
      expect(drawn).toHaveLength(recorded.length);
      drawn.forEach((staff, i) => {
        const [now, before] = [numbers(staff), numbers(recorded[i]!)];
        expect(now.length, recorded[i]).toBe(before.length);
        const moved = Math.max(...now.map((n, j) => Math.abs(n - before[j]!)));
        expect(moved, `${clef}, ${staffCase.name}: ${recorded[i]}`).toBeLessThan(0.5);
      });
    }
  }
});

test('the names and the degrees under a row of 8 notes: 16px or more, and none touches another', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop');
  await ready(page);
  for (const staffCase of LAB_CASES.filter(({ row }) => row)) {
    for (const svg of await (await draw(page, 'treble', staffCase)).locator('svg').all()) {
      const words = await svg.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const scale = box.width / (el as SVGSVGElement).viewBox.baseVal.width;
        return [...el.querySelectorAll('text[font-weight="700"]')].map((text) => {
          const { left, right, bottom } = text.getBoundingClientRect();
          const size = Number(text.getAttribute('font-size')) * scale;
          return {
            left: left - box.left,
            right: box.right - right,
            end: right - box.left,
            size,
            line: Math.round(bottom),
          };
        });
      });
      for (const word of words) {
        expect(word.size).toBeGreaterThanOrEqual(15.99);
        expect(Math.min(word.left, word.right), staffCase.name).toBeGreaterThanOrEqual(0);
        const after = words.filter((w) => w.line === word.line && w.left > word.left);
        for (const next of after) expect(next.left - word.end, staffCase.name).toBeGreaterThan(0);
      }
    }
  }
});
