import { ptBR } from '@clube/i18n';
import { type Page, expect, test } from '@playwright/test';
import { giveAnswer, rightAnswers } from './support/answers';
import { tryRound, wrongAnswer } from './support/trial';

/** Below this nothing is heard (about -60 dB); a piano note in the middle of a round is far above. */
const SILENCE = 0.001;

/** Listens to what goes to the speakers, whatever plays it. Before the page loads. */
const meter = (page: Page) =>
  page.addInitScript(() => {
    const analysers: AnalyserNode[] = [];
    const connect = AudioNode.prototype.connect as (this: AudioNode, ...to: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...to: unknown[]) {
      if (to[0] instanceof AudioDestinationNode && this.context instanceof AudioContext) {
        const analyser = new AnalyserNode(this.context, { fftSize: 2048 });
        connect.call(this, analyser);
        analysers.push(analyser);
      }
      return connect.apply(this, to);
    } as typeof AudioNode.prototype.connect;
    (window as { __level?: () => number }).__level = () =>
      Math.max(
        0,
        ...analysers.flatMap((analyser) => {
          const wave = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(wave);
          return [...wave].map(Math.abs);
        }),
      );
  });

const level = (page: Page) => page.evaluate(() => (window as unknown as { __level: () => number }).__level());

/** The loudest moment of the next `ms`. */
async function loudest(page: Page, ms: number) {
  let max = 0;
  for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(40))
    max = Math.max(max, await level(page));
  return max;
}

const sounding = (page: Page) => expect.poll(() => level(page), { intervals: [40] }).toBeGreaterThan(SILENCE * 5);
/** Silent soon after a tap, and still silent when the next notes of the sound would have come. */
async function silent(page: Page) {
  await page.waitForTimeout(250);
  expect(await loudest(page, 1500)).toBeLessThan(SILENCE);
}

for (const [what, part, at, right] of [
  ['a sequence of notes, after a right answer', 'T7.10', 3, true],
  ['two chords, after a wrong answer', 'T12.3', 3, false],
] as const) {
  test(`the feedback stops with its question: ${what}`, async ({ page, request }, info) => {
    test.slow();
    await meter(page);
    const { sessionId } = await tryRound(page, request, info, part, part === 'T7.10' ? 1 : 2, 3, { realTime: true });
    const round = await rightAnswers(sessionId);
    const next = page.getByRole('button', { name: ptBR.round.continue });
    for (const { question, answer } of round.slice(0, at)) {
      await giveAnswer(page, question, answer);
      await next.click();
    }
    const give = async (i: number) => {
      const { question, answer } = round[i]!;
      expect(question.kind).toBe('find');
      await giveAnswer(page, question, right ? answer : wrongAnswer(question, answer));
      await expect(page.getByRole('status')).toBeVisible();
      await sounding(page);
    };

    // the next question, on a tap that waits for nothing
    await give(at);
    await next.click();
    await expect(page.getByRole('progressbar', { name: `Pergunta ${at + 2} de 10` })).toBeVisible();
    await silent(page);

    // the exit dialog pauses the round; back in it, "Ouvir" plays again
    await give(at + 1);
    await page.getByRole('button', { name: ptBR.round.exit }).click();
    await silent(page);
    await page.getByRole('button', { name: ptBR.round.keepPlaying }).click();
    await page.getByRole('status').getByRole('button', { name: ptBR.round.listenNote }).click();
    await sounding(page);

    // leaving the round
    await page.getByRole('button', { name: ptBR.round.exit }).click();
    await page.getByRole('button', { name: ptBR.round.leave, exact: true }).click();
    await expect(page.getByRole('progressbar', { name: /^Pergunta/ })).toHaveCount(0);
    await silent(page);
  });
}
