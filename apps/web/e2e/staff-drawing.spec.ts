import { fileURLToPath } from 'node:url';
import { type Page, expect, test } from '@playwright/test';
import { build } from 'vite';
import type { StaffCase } from './support/staff-page';

/** Places a note can be in: up to 2 ledger lines below and above, and the space after them. */
const LOWEST = -5;
const HIGHEST = 13;
const every = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => [LOWEST + i]);
const above = every.filter(([step]) => step! >= 0);
const below = every.filter(([step]) => step! <= 8);
/** Monte a sequência: 4 notes over, under and across the staff; the 1st is the one found cut (Dó, Lá, Si, Ré). */
const sequences = [
  [10, 8, 9, 11],
  [13, 12, 11, 10],
  [-5, -4, -3, -2],
  [LOWEST, 4, 6, HIGHEST],
];
/** "pedida" and "tocada": the lowest and the highest, each next to one on the staff. */
const pairs = [
  [LOWEST, 4],
  [4, HIGHEST],
  [LOWEST, HIGHEST],
];
/** Hastes: Dó3 to Lá4 on the treble clef; a stem going the wrong way is only drawn on the notes inside the staff. */
const stemUp = every.filter(([step]) => step! >= -2 && step! <= 8);
const stemDown = every.filter(([step]) => step! >= 0 && step! <= 10);
/** T10: two notes of one attack, at most an octave apart: at the ends, in the middle, and a 2nd side by side. */
const chords = [
  [LOWEST, LOWEST + 7],
  [HIGHEST - 7, HIGHEST],
  [2, 3],
  [LOWEST, LOWEST + 1],
];
/** T9: the two sharps and the two flats taught, and signs on the outer spaces (the builder moves them from -1 to 9). */
const sharps = [
  { sign: 'sharp', step: 8 },
  { sign: 'sharp', step: 5 },
] as const;
const flats = [
  { sign: 'flat', step: 4 },
  { sign: 'flat', step: 7 },
] as const;
const outer = [
  { sign: 'flat', step: 9 },
  { sign: 'sharp', step: -1 },
  { sign: 'sharp', step: 9 },
] as const;
const CASES: StaffCase[] = [
  { name: 'card', width: 328, staves: [...every, ...sequences] },
  { name: 'card with words', width: 328, labels: true, staves: pairs },
  { name: 'card always tall', width: 328, tall: true, staves: every },
  { name: 'card with room below', width: 328, tall: 'below', staves: below },
  { name: 'card on a computer', width: 480, staves: [[LOWEST], [HIGHEST], ...sequences] },
  { name: 'answer', width: 160, option: true, staves: every },
  { name: 'small answer', width: 130, option: true, oneNote: true, staves: every },
  { name: 'small answer always tall', width: 130, option: true, oneNote: true, tall: true, staves: every },
  { name: 'small answer with room above', width: 130, option: true, oneNote: true, tall: 'above', staves: above },
  { name: 'small answer with room below', width: 130, option: true, oneNote: true, tall: 'below', staves: below },
  { name: 'card, stem up', width: 328, stem: 'up', staves: stemUp },
  { name: 'card, stem down', width: 328, stem: 'down', staves: stemDown },
  { name: 'small answer, stem up', width: 130, option: true, oneNote: true, stem: 'up', staves: stemUp },
  { name: 'small answer, stem down', width: 130, option: true, oneNote: true, stem: 'down', staves: stemDown },
  { name: 'card with two sharps', width: 328, keySigns: [...sharps], staves: [[], ...pairs, ...sequences] },
  { name: 'card with two flats', width: 328, keySigns: [...flats], staves: [[], ...pairs] },
  { name: 'card with signs out of the staff', width: 328, keySigns: [...outer], staves: [[], [4]] },
  { name: 'card with notes together', width: 328, together: true, staves: chords },
  { name: 'answer with notes together', width: 160, option: true, together: true, staves: chords },
  { name: 'key signature only', width: 220, compact: true, keySigns: [...outer], staves: [[]] },
  {
    name: 'answer with a key signature',
    width: 160,
    option: true,
    keySigns: [...sharps],
    staves: [[], [LOWEST], [HIGHEST]],
  },
];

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

for (const clef of ['treble', 'bass'] as const) {
  test(`no staff cuts its clef or a note: ${clef}`, async ({ page }, info) => {
    // the size of each staff is in the cases, not in the screen
    test.skip(info.project.name !== 'desktop');
    test.slow();
    await page.goto('/');
    await page.addScriptTag({ content: script });
    const cut: string[] = [];
    for (const staffCase of CASES) {
      await page.evaluate(([c, one]) => window.showStaves(c, one), [clef, staffCase] as const);
      const staves = page.locator('[data-steps]');
      await expect(staves.locator('svg')).toHaveCount(staffCase.staves.length);
      for (const staff of await staves.all()) {
        // as drawn, and then with whatever the edge of the drawing hides, above and below
        const svg = staff.locator('svg');
        const box = (await staff.boundingBox())!;
        const clip = { x: box.x, y: box.y - 25, width: box.width, height: box.height + 50 };
        const shown = await page.screenshot({ clip, fullPage: true });
        await svg.evaluate((el) => (el.style.cssText += 'overflow:visible;clip-path:inset(-60px 0)'));
        const whole = await page.screenshot({ clip, fullPage: true });
        const pixels = await changedPixels(page, [shown, whole]);
        if (pixels > 0) cut.push(`${staffCase.name}, notes ${await staff.getAttribute('data-steps')}: ${pixels}px`);
        // the box keeps the place of the whole drawing, so nothing on the screen goes over it
        const sizes = await svg.evaluate((el) => [el.getBoundingClientRect().height, el.parentElement!.clientHeight]);
        expect(Math.abs(sizes[0]! - sizes[1]!), staffCase.name).toBeLessThanOrEqual(1);
      }
    }
    expect(cut).toEqual([]);
  });
}
