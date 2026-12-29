/**
 * T8.3 · Graus e tônica (sheet `docs/trilha/T8-escala-maior/FICHA.md`; catalog
 * `ITENS-DE-REFERENCIA.md`). The five scales are given ready, with their right spellings, so the
 * tonic is not always Dó; nothing asks to build them before T8.4 and T8.5. A degree is never shown
 * on the scale given: it is what is asked.
 *
 * - N1: EM18 the degree of a name, EM19 the name of a degree, EM20 three degrees linked to their names
 *   (Pares);
 * - N2: EM21 the tonic, EM22 the name of the scale, EM23 the tonic again at the octave (one degree,
 *   in two places).
 */
import { evenly, placed } from '../drawing';
import { nameOf } from '../pitch/names';
import { pitchQuestion } from '../pitch/pitch-question';
import type { NotePairsQuestion, PitchOption } from '../pitch/questions';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { scaleName, scaleRun, MAJOR_SCALES } from './scales';
import type { ScaleChoice } from './t8-order';

/** EM18 (N1): "Em Sol maior, que grau é o Mi?": the scale given, four degrees. */
export const EM18 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM18',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale);
    const degree = evenly(state, 'EM18:degree', [2, 3, 4, 5, 6, 7]);
    const others = shuffle(
      state.random,
      [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== degree),
    ).slice(0, 3);
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'degree', value: degree },
      others.map((value) => ({ kind: 'degree', value })),
    );
    return pitchQuestion(state, 'degreeOfNote', { type: 'run', notes: run }, options, want, {
      scale: scaleName(scale),
      note: run[degree - 1]!,
    });
  },
});

/** EM19 (N1): "Em Ré maior, qual nota é o grau 4?": four names of the scale. */
export const EM19 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM19',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale);
    const degree = evenly(state, 'EM19:degree', [2, 3, 4, 5, 6, 7]);
    const others = shuffle(
      state.random,
      run.slice(0, 7).filter((_, i) => i !== degree - 1),
    ).slice(0, 3);
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'name', name: nameOf(run[degree - 1]!) },
      others.map((p) => ({ kind: 'name', name: nameOf(p) })),
    );
    return pitchQuestion(state, 'noteOfDegree', { type: 'run', notes: run }, options, want, {
      scale: scaleName(scale),
      degree,
    });
  },
});

/** EM20 (N1): three degrees (never 1: no tonic at both ends) linked to their names; ✓ 3, ~ 1, ✗ 0. */
export const EM20 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM20',
  game: 'pairs',
  draw: (input): NotePairsQuestion => {
    const { state } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale);
    const degrees = shuffle(state.random, [2, 3, 4, 5, 6, 7])
      .slice(0, 3)
      .sort((a, b) => a - b);
    const right = shuffle(
      state.random,
      degrees.map((d) => run[d - 1]!),
    );
    return {
      kind: 'notePairs',
      index: state.index,
      left: [],
      right,
      degrees,
      run,
      matches: degrees.map((d) => right.indexOf(run[d - 1]!)),
    };
  },
});

/**
 * EM21 (N2): the tonic of a scale given whole, going up or down: the tonic and two other names of it
 * (never the scale's name in the text: "Qual é a tônica desta escala maior?").
 */
export const EM21 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM21',
  game: 'lightning',
  options: 3,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const direction = evenly(state, 'EM21:way', ['up', 'down'] as const);
    const run = scaleRun(scale, direction);
    const up = scaleRun(scale);
    const others = shuffle(state.random, up.slice(1, 7)).slice(0, 2);
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'name', name: nameOf(up[0]!) },
      others.map((p) => ({ kind: 'name', name: nameOf(p) })),
    );
    return pitchQuestion(state, 'whichTonic', { type: 'run', notes: run }, options, want, { direction });
  },
});

/** EM22 (N2): the name of a scale given whole, up or down, among three of the five. */
export const EM22 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM22',
  game: 'lightning',
  options: 3,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const direction = evenly(state, 'EM22:way', ['up', 'down'] as const);
    const others = shuffle(
      state.random,
      MAJOR_SCALES.filter((s) => s !== scale),
    ).slice(0, 2);
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'scale', tonic: scaleName(scale) },
      others.map((s) => ({ kind: 'scale', tonic: scaleName(s) })),
    );
    return pitchQuestion(state, 'whichScaleName', { type: 'run', notes: scaleRun(scale, direction) }, options, want, {
      direction,
    });
  },
});

/**
 * EM23 (N2): the tonic at both ends of the scale given. Two questions that alternate: "o primeiro e o
 * último são quantos graus diferentes?" (one, in two places: "Um grau só" or "Dois graus
 * diferentes") and "que grau é o do fim?" (1, or a degree next to it, 2 or 7: 8 is a place, not a
 * new degree, and is never offered against 1).
 */
export const EM23 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM23',
  game: 'lightning',
  options: 2,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const direction = evenly(state, 'EM23:way', ['up', 'down'] as const);
    const run = scaleRun(scale, direction);
    const visual = { type: 'run', notes: run } as const;
    const tonic = run[0]!;
    if (evenly(state, 'EM23:ask', ['count', 'degree']) === 'count') {
      const options = placed<PitchOption>(state, want, { kind: 'word', value: 'oneDegree' }, [
        { kind: 'word', value: 'twoDegrees' },
      ]);
      return pitchQuestion(state, 'tonicDegrees', visual, options, want, { note: tonic, direction });
    }
    // the degree of the tonic at the end of the run (the upper one going up, the lower going down)
    const other = pick(state.random, [2, 7]);
    const options = placed<PitchOption>(state, want, { kind: 'degree', value: 1 }, [{ kind: 'degree', value: other }]);
    return pitchQuestion(state, 'upperTonicDegree', visual, options, want, { note: run[7]!, direction });
  },
});
