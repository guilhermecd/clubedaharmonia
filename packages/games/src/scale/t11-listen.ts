/**
 * The scales of T11 by ear (sheet `docs/trilha/T11-escalas-menores/FICHA.md`, "Escuta"): piano, a note
 * every 500 ms, always heard to the end with the sound on. In a comparison only the scale changes:
 * same tonic, register, way, timing and level.
 *
 * - T11.1: EMN01 which scale has the minor third; T11.5: EMN23 which stretch has the 7 a semitone
 *   from the tonic;
 * - T11.8: EMN36 which is minor (or major), EMN37 the scale written, EMN38 major or minor, EMN39
 *   natural or harmonic, EMN40 the form of one scale, EMN41 the way there and back, EMN42 which last
 *   step is nearer to the tonic.
 *
 * The classical melodic going down is never asked by ear apart from the natural: they are one sound.
 */
import { type MinorForm, type PitchedNote, type ScaleMode } from '@clube/theory';
import { evenly } from '../drawing';
import { pianoNote, RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS } from '../listen/piano';
import type { ListenOption, ListenPrompt, Sound } from '../listen/questions';
import { runQuestion, runSound, soundOptions } from '../listen/run-question';
import { shuffle } from '../random';
import type { Family, FamilyDraw } from '../v2/rounds';
import { type MinorId, minorName, runOn, upperStretch } from './minor-scales';
import { family, inRegister, tonicFor, type Tonics, wayFor } from './t11-common';

type Direction = 'up' | 'down';
const FORMS = ['natural', 'harmonic', 'melodic'] as const;

const listening = (id: string, options: number, draw: (input: FamilyDraw) => ReturnType<Family['draw']>): Family => ({
  ...family(id, 'listen', draw, options),
  modality: 'auditory',
});

/** Two sounds of one tonic, the one asked for at `want`. */
function which(
  input: FamilyDraw,
  id: string,
  prompt: ListenPrompt,
  tonic: MinorId,
  right: readonly PitchedNote[],
  other: readonly PitchedNote[],
) {
  const [a, b] = inRegister(input, id, tonic, [right, other]).map(runSound);
  const sounds = input.want === 0 ? [a!, b!] : [b!, a!];
  return runQuestion(input.state, prompt, sounds, soundOptions(2), input.want);
}

/** EMN01: a major and a natural minor scale going up: which has the minor third. */
export const EMN01 = (tonics: Tonics) =>
  listening('EMN01', 2, (input) => {
    const tonic = tonicFor(input, 'EMN01', tonics);
    return which(input, 'EMN01', 'whichMinorThird', tonic, runOn(tonic, 'natural'), runOn(tonic, 'major'));
  });

/** EMN23: the degrees 5 to 8 of the natural and of the harmonic: which has the 7 a semitone from the tonic. */
export const EMN23 = (tonics: Tonics) =>
  listening('EMN23', 2, (input) => {
    const tonic = tonicFor(input, 'EMN23', tonics);
    const [harmonic, natural] = [upperStretch(tonic, 'harmonic'), upperStretch(tonic, 'natural')];
    return which(input, 'EMN23', 'whichLeadingTone', tonic, harmonic, natural);
  });

/** A minor form to hear one way: going down, the melodic would be the natural again. */
const minorHeard = (input: FamilyDraw, id: string, direction: Direction): MinorForm =>
  direction === 'up'
    ? evenly(input.state, `${id}:up`, FORMS)
    : evenly(input.state, `${id}:down`, ['natural', 'harmonic'] as const);

/** EMN36: the major and a minor scale of one tonic: which is the minor, or the major, in turn. */
export const EMN36 = (tonics: Tonics) =>
  listening('EMN36', 2, (input) => {
    const tonic = tonicFor(input, 'EMN36', tonics);
    const direction = wayFor(input, 'EMN36');
    const minor = runOn(tonic, minorHeard(input, 'EMN36', direction), direction);
    const major = runOn(tonic, 'major', direction);
    return evenly(input.state, 'EMN36:ask', ['minor', 'major'] as const) === 'minor'
      ? which(input, 'EMN36', 'whichMinorScale', tonic, minor, major)
      : which(input, 'EMN36', 'whichMajorScale', tonic, major, minor);
  });

/** EMN37: one scale heard, three written on the same tonic, their names not told. */
export const EMN37 = (tonics: Tonics, modes: readonly ScaleMode[], ways: readonly Direction[]) =>
  listening('EMN37', 3, (input) => {
    const { state, want } = input;
    const tonic = tonicFor(input, 'EMN37', tonics);
    const direction = wayFor(input, 'EMN37', ways);
    const heard = evenly(state, 'EMN37:mode', modes);
    const others = shuffle(
      state.random,
      modes.filter((m) => m !== heard),
    );
    const order = [...others.slice(0, want), heard, ...others.slice(want)];
    const [keys] = inRegister(input, 'EMN37', tonic, [runOn(tonic, heard, direction)]);
    const options = order.map((m): ListenOption => ({ kind: 'run', value: runOn(tonic, m, direction) }));
    return runQuestion(state, 'scaleOfRun', [runSound(keys!)], options, want);
  });

const text = (value: 'modeMajor' | 'modeMinor' | 'formNatural' | 'formHarmonic' | 'formMelodic'): ListenOption => ({
  kind: 'text',
  value,
});

/** EMN38: one scale: major or minor, the minor in the forms taught. */
export const EMN38 = (tonics: Tonics) =>
  listening('EMN38', 2, (input) => {
    const { state, want } = input;
    const tonic = tonicFor(input, 'EMN38', tonics);
    const direction = wayFor(input, 'EMN38');
    const mode = want === 0 ? 'major' : minorHeard(input, 'EMN38', direction);
    const [keys] = inRegister(input, 'EMN38', tonic, [runOn(tonic, mode, direction)]);
    return runQuestion(state, 'scaleMode', [runSound(keys!)], [text('modeMajor'), text('modeMinor')], want);
  });

/** EMN39: the natural and the harmonic, whole or from 5 to 8: which has the leading tone, or which is harmonic. */
export const EMN39 = (tonics: Tonics) =>
  listening('EMN39', 2, (input) => {
    const { state } = input;
    const tonic = tonicFor(input, 'EMN39', tonics);
    const whole = evenly(state, 'EMN39:shape', ['whole', 'stretch'] as const) === 'whole';
    // the 7 goes to the tonic after it only going up
    const asksForm = evenly(state, 'EMN39:ask', [true, false]);
    const direction = asksForm ? wayFor(input, 'EMN39') : 'up';
    const run = (form: MinorForm) => (whole ? runOn(tonic, form, direction) : upperStretch(tonic, form, direction));
    return which(
      input,
      'EMN39',
      asksForm ? 'whichHarmonicForm' : 'whichLeadingTone',
      tonic,
      run('harmonic'),
      run('natural'),
    );
  });

const FORM_TEXTS = [text('formNatural'), text('formHarmonic'), text('formMelodic')];

/** EMN40: one minor scale going up, its tonic told: which of the three forms. */
export const EMN40 = (tonics: Tonics) =>
  listening('EMN40', 3, (input) => {
    const { state, want } = input;
    const tonic = tonicFor(input, 'EMN40', tonics);
    const [keys] = inRegister(input, 'EMN40', tonic, [runOn(tonic, FORMS[want]!)]);
    return runQuestion(state, 'minorForm', [runSound(keys!)], FORM_TEXTS, want, { scale: minorName(tonic) });
  });

/** A scale up and down with its top once: 15 notes, the last one twice as long (four bars of 4/4). */
const thereAndBack = (tonic: MinorId, form: MinorForm) => [
  ...runOn(tonic, form, 'up'),
  ...runOn(tonic, form, 'down').slice(1),
];
const phrase = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) =>
    pianoNote(
      k,
      i * RUN_ATTACK_SECONDS,
      i === keys.length - 1 ? RUN_ATTACK_SECONDS + RUN_NOTE_SECONDS : RUN_NOTE_SECONDS,
    ),
  ),
});

/** EMN41: a scale up and down (15 notes): the way there and back written, in its part from 5 to 8 and back. */
export const EMN41 = (tonics: Tonics) =>
  listening('EMN41', 3, (input) => {
    const { state, want } = input;
    const tonic = tonicFor(input, 'EMN41', tonics);
    const heard = evenly(state, 'EMN41:form', FORMS);
    const others = shuffle(
      state.random,
      FORMS.filter((f) => f !== heard),
    );
    const order = [...others.slice(0, want), heard, ...others.slice(want)];
    const [keys] = inRegister(input, 'EMN41', tonic, [thereAndBack(tonic, heard)]);
    const options = order.map((f): ListenOption => ({ kind: 'run', value: thereAndBack(tonic, f).slice(4, 11) }));
    return runQuestion(state, 'scaleThereAndBack', [phrase(keys!)], options, want, { scale: minorName(tonic) });
  });

/** EMN42: the tonic, then two ways to end on it: which has its first note nearer (or farther), in turn. */
export const EMN42 = (tonics: Tonics) =>
  listening('EMN42', 2, (input) => {
    const { state, want } = input;
    const tonic = tonicFor(input, 'EMN42', tonics);
    const ask = evenly(state, 'EMN42:ask', ['nearerToTonic', 'fartherFromTonic'] as const);
    const near = upperStretch(tonic, 'harmonic').slice(2);
    const far = upperStretch(tonic, 'natural').slice(2);
    const [first, a, b] = inRegister(input, 'EMN42', tonic, [
      [near[1]!],
      ...(ask === 'nearerToTonic' ? [near, far] : [far, near]),
    ]).map(runSound);
    const sounds = want === 0 ? [first!, a!, b!] : [first!, b!, a!];
    return runQuestion(state, ask, sounds, soundOptions(2), want, { reference: true, scale: minorName(tonic) });
  });
