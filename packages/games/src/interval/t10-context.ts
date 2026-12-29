/**
 * T10.10.N2 · intervals in a written bar (sheet `docs/trilha/T10-intervalos/FICHA.md`; IN76–IN78): two
 * notes in a row under a key signature, outlined together. The key signature and the signs of the
 * bar decide what each note is (`resolveBars`, as in T9), and only then the interval is counted.
 */
import {
  type Clef,
  type IntervalClass,
  intervalOf,
  keyAlteration,
  type Letter,
  noteAtStep,
  type PitchedNote,
  writableAndPlayable,
  type PrintedSign,
  SIMPLE_CLASSES,
} from '@clube/theory';
import { clefInTurn, evenly, half, one } from '../drawing';
import { scoreOf, scoreSounds } from '../keysig/score';
import { keyNames } from '../keysig/signatures';
import type { MeterScore } from '../rhythm/meter-questions';
import type { ScaleId } from '../scale/scales';
import type { FamilyDraw } from '../v2/rounds';
import { classKey } from './questions';
import { card, classQuestion, family, spot } from './t10-common';

const SIGNED: readonly ScaleId[] = ['G', 'D', 'F', 'Bb'];

/** A bar (or two of 2/4) and the class of its two outlined notes. */
interface Passage {
  readonly score: MeterScore;
  readonly interval: IntervalClass;
}

const letterAt = (step: number, clef: Clef): Letter => noteAtStep(step, clef).note.letter;
const altered = (key: ScaleId, letter: Letter) => keyAlteration(keyNames(key), letter);

/** The pitches of the outlined pair, read under the key signature. */
export function pairOfScore(score: MeterScore, key: ScaleId): [PitchedNote, PitchedNote] {
  const sounds = scoreSounds(score, keyNames(key));
  const [a, b] = [sounds[score.pair!], sounds[score.pair! + 1]];
  if (!a || !b) throw new Error('the outlined pair has two notes');
  return [a, b];
}

/**
 * A bar of 2/4 with two semínimas or of 4/4 with four, or 2/4 with colcheias, and its pair. `sign`
 * is a local sign on one of the two: it changes what the key signature says of it.
 */
function passage(input: FamilyDraw, key: ScaleId, local: boolean, short = false): Passage {
  const { state } = input;
  const clef = clefInTurn(state, 'T10');
  for (let tries = 0; tries < 400; tries++) {
    const beats = short || half(state, 'T10:beats') ? 2 : 4;
    const eighths = !short && beats === 2 && half(state, 'T10:eighths');
    const count = beats === 4 || eighths ? 4 : 2;
    const pair = one(state, count === 2 ? [0] : [0, 1, 2]);
    const steps: number[] = [one(state, [0, 1, 2, 3, 4, 5, 6, 7, 8])];
    while (steps.length < count) {
      const asked = steps.length === pair + 1;
      const move = one(state, asked ? [1, 2, 3, 4, 5, 6, 7] : [1, 2]) * (state.random() < 0.5 ? 1 : -1);
      steps.push(steps.at(-1)! + move);
    }
    if (!steps.every((s) => s >= -1 && s <= 9)) continue;
    const letters = [letterAt(steps[pair]!, clef), letterAt(steps[pair + 1]!, clef)];
    const at = local ? one(state, [0, 1]) : -1;
    // the key signature must matter: it alters one of the two (or its alteration is cancelled there)
    if (key !== 'C' && !letters.some((l, i) => altered(key, l) !== 0 && (!local || i === at))) continue;
    const sign: PrintedSign = local ? 'natural' : 'none';
    const events = steps.map((step, i) => ({
      step,
      ...(local && i === pair + at ? { sign } : {}),
      ...(eighths ? { figure: 'eighth' as const } : {}),
    }));
    // a note before the pair at the same place would hold no sign: the local one is the first there
    if (local && steps.slice(0, pair + at).includes(steps[pair + at]!)) continue;
    const score = scoreOf(clef, key, beats, [events], { pair });
    const [a, b] = pairOfScore(score, key);
    const interval = intervalOf(a, b);
    if (!interval || interval.number === 1 || !writableAndPlayable(a, clef) || !writableAndPlayable(b, clef)) continue;
    return { score, interval };
  }
  throw new Error(`T10.10: no passage in ${key}`);
}

const inContext = (id: string, local: boolean) =>
  family(
    id,
    'lightning',
    (input) => {
      const { score, interval } = passage(input, evenly(input.state, `T10:${id}:key`, SIGNED), local);
      return classQuestion(input, 'inContext', interval, SIMPLE_CLASSES, { visual: { type: 'measure', score } });
    },
    4,
  );

/** IN76: a note altered by the key signature, no sign beside it. */
export const IN76 = inContext('IN76', false);
/** IN77: a bequadro beside the note that the key signature alters. */
export const IN77 = inContext('IN77', true);

/** The class someone who forgot the key signature would give, when it exists. */
function withoutKey(score: MeterScore): IntervalClass | undefined {
  const [a, b] = [score.notes[score.pair!]!.pitch!, score.notes[score.pair! + 1]!.pitch!];
  return intervalOf(a, b);
}

/** IN78: four short bars with their analysis; the wrong one forgets the key signature. */
export const IN78 = family(
  'IN78',
  'spot',
  (input) => {
    const { state } = input;
    const wrongKey = evenly(state, 'T10:IN78:key', SIGNED);
    for (let tries = 0; tries < 60; tries++) {
      const bad = passage(input, wrongKey, false, true);
      const said = withoutKey(bad.score);
      if (!said || classKey(said) === classKey(bad.interval)) continue;
      const others = (['C', 'G', 'D', 'F', 'Bb'] as const).filter((k) => k !== wrongKey);
      others.splice(Math.floor(state.random() * others.length), 1);
      const right = others.map((key) => passage(input, key, false, true));
      const show = ({ score }: Passage, interval: IntervalClass) =>
        card({ type: 'class', interval }, { type: 'measure', score });
      return spot(
        input,
        'wrongAnalysis',
        show(bad, said),
        right.map((p) => show(p, p.interval)),
      );
    }
    throw new Error('IN78: no wrong analysis');
  },
  4,
);
