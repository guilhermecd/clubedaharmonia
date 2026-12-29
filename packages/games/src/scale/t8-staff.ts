/**
 * T8.7 · A escala maior na pauta (sheet `docs/trilha/T8-escala-maior/FICHA.md`, "Pauta"; catalog
 * `ITENS-DE-REFERENCIA.md`). Both clefs, five questions on each in a round when it can be (the
 * level prepares the clef of each question); the five scales from the registers of the sheet
 * (treble Dó4, Sol4, Ré4, Fá4, Si♭3; bass Dó3, Sol2, Ré3, Fá2, Si♭2), each up to its octave.
 *
 * Notes are isolated whole notes, each with its own sign: no time signature, no bar, no key
 * signature (T9). A natural is written without a sign; a ♮ there would be a sign of courtesy.
 *
 * - N1: EM37 the name of a written note, EM38 its degree in a scale told, EM39 its key (exact pitch);
 * - N2: EM40 a degree written (place and sign), EM41 the written note that fills a segment, EM42 the
 *   names of written notes in order (Monte a sequência);
 * - N3: EM43 the card with a wrong pitch, EM44 the card with a wrong spelling of a right sound,
 *   EM45 the correction of a marked note, EM46 a wrong note corrected on the staff.
 */
import {
  type Clef,
  midiOf,
  pitchedNote,
  type PitchedNote,
  signOfAccidental,
  simpleSpellings,
  staffPosition,
} from '@clube/theory';
import { type DrawState, evenly, placed } from '../drawing';
import type { FindQuestion, KeyboardView, PlaceQuestion, TrailQuestion } from '../keyboard/questions';
import { viewFrom } from '../keyboard/windows';
import { nameOf } from '../pitch/names';
import { pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption } from '../pitch/questions';
import { pick, shuffle } from '../random';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { ScaleItem } from './questions';
import { scaleSequence } from './scale-sequence';
import { ALTERED_DEGREES, type ScaleId, scaleName, scaleRun } from './scales';
import { otherNames, SIMPLE_NAMES, withOctaveOf, writtenOf } from './t8-common';
import { extraOf, outsideOf, type ScaleChoice } from './t8-order';

/** The clef of a question: the one the level prepared, or each in turn. */
const clefOf = (input: FamilyDraw): Clef =>
  extraOf(input).clef ?? evenly(input.state, 'T8.7:clef', ['treble', 'bass'] as const);

/** A note of the scale on a clef: degree 1 to 8 (the lower tonic to the upper one). */
const noteOf = (scale: ScaleId, clef: Clef, degree: number) => scaleRun(scale, 'up', clef)[degree - 1]!;

/** The scales with a sign (EM44 needs one to respell). */
const SIGNED: readonly ScaleId[] = ['G', 'D', 'F', 'Bb'];

/** A degree of a scale, altered or natural each in turn (both are asked in a round of each clef). */
function degreeOf(state: DrawState, family: string, scale: ScaleId, from = 1, to = 8): number {
  const altered = ALTERED_DEGREES[scale].filter((d) => d >= from && d <= to);
  const natural = [1, 2, 3, 4, 5, 6, 7, 8].filter((d) => d >= from && d <= to && !altered.includes(d));
  const wantSign = altered.length > 0 && evenly(state, `${family}:sign`, [true, false]);
  return pick(state.random, wantSign ? altered : natural);
}

/** EM37 (N1): "Que nota está escrita?": a note alone on a staff, four names. */
export const EM37 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM37',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const note = noteOf(scale, clef, degreeOf(state, 'EM37', scale));
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'name', name: nameOf(note) },
      otherNames(state, note).map((p) => ({ kind: 'name', name: nameOf(p) })),
    );
    return pitchQuestion(state, 'writtenNote', { type: 'staff', clef, notes: [writtenOf(note)] }, options, want);
  },
});

/** EM38 (N1): "Em Sol maior, que grau é esta nota?": the note alone on a staff, four degrees. */
export const EM38 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM38',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const degree = degreeOf(state, 'EM38', scale, 2, 7);
    const note = noteOf(scale, clef, degree);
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
    return pitchQuestion(state, 'degreeOfWritten', { type: 'staff', clef, notes: [writtenOf(note)] }, options, want, {
      scale: scaleName(scale),
    });
  },
});

/** Keyboards of 15 white keys with the Dó central marked, holding every note of T8 on each clef. */
const READING: Readonly<Record<Clef, readonly KeyboardView[]>> = {
  treble: [
    { ...viewFrom(pitchedNote('B', 3), 15), reference: 60 },
    { ...viewFrom(pitchedNote('F', 3), 15), reference: 60 },
  ],
  bass: [{ ...viewFrom(pitchedNote('E', 2), 15), reference: 60 }],
};

/** EM39 (N1): "Toque a nota escrita": its exact key, on a keyboard with the Dó central marked. */
export const EM39 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM39',
  game: 'find',
  draw: (input): FindQuestion => {
    const { state } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const note = noteOf(scale, clef, degreeOf(state, 'EM39', scale));
    const target = midiOf(note);
    const view = READING[clef].find((v) => {
      const low = midiOf(v.first);
      return target > low && target < low + 25;
    })!;
    return {
      kind: 'find',
      index: state.index,
      keyboard: view,
      prompt: { type: 'staff', note, clefSign: clef },
      taps: 1,
      targets: [target],
    };
  },
});

const stepOf = (p: PitchedNote, clef: Clef) => staffPosition(p, clef).step;

/**
 * A degree written on the staff between the tonic (written, fixed) and its octave: there, each letter
 * has one place. EM40 starts the note away from the answer; EM46 where it was written wrong.
 */
function writeDegree(state: DrawState, clef: Clef, scale: ScaleId, degree: number, wrong?: PitchedNote): PlaceQuestion {
  const tonic = noteOf(scale, clef, 1);
  const right = noteOf(scale, clef, degree);
  const low = stepOf(tonic, clef);
  const target = stepOf(right, clef);
  const free = [1, 2, 3, 4, 5, 6, 7].map((d) => low + d).filter((s) => s !== target);
  return {
    kind: 'place',
    index: state.index,
    clefSign: clef,
    prompt: wrong
      ? { type: 'fixWritten', scale: scaleName(scale), degree, written: writtenOf(wrong) }
      : { type: 'scaleDegree', scale: scaleName(scale), degree },
    start: wrong ? stepOf(wrong, clef) : pick(state.random, free),
    minStep: low,
    maxStep: low + 7,
    targets: [target],
    signs: true,
    context: { step: low, sign: signOfAccidental(tonic.note.accidental) },
    targetSign: signOfAccidental(right.note.accidental),
  };
}

/** EM40 (N2): "Escreva o grau 7 de Sol maior": the place and the sign. */
export const EM40 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM40',
  game: 'place',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    return writeDegree(state, clefOf(input), scale, degreeOf(state, 'EM40', scale, 2, 7));
  },
});

/** Three notes in a row of a scale on a clef, written. */
function writtenSegment(state: DrawState, scale: ScaleId, clef: Clef, mustHold?: number) {
  const run = scaleRun(scale, 'up', clef);
  const starts = [0, 1, 2, 3, 4, 5].filter(
    (s) => mustHold === undefined || (mustHold - 1 >= s && mustHold - 1 < s + 3),
  );
  const from = pick(state.random, starts);
  return { notes: run.slice(from, from + 3), from };
}

/** Written notes as cards on a staff, each with its sign (a `card` of Ache o erro, nothing said on it). */
const staffCard = (clef: Clef, notes: readonly PitchedNote[], marked?: number): PitchOption => ({
  kind: 'card',
  visual: { type: 'staffRun', clef, notes: notes.map(writtenOf), ...(marked !== undefined ? { marked } : {}) },
  claim: { type: 'none' },
});

/**
 * EM41 (N2): "Em Ré maior, qual nota completa o trecho?": three written notes, one place empty; four
 * written notes to choose from (reading the staff is the answer, never the text).
 */
export const EM41 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM41',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const degree = degreeOf(state, 'EM41', scale, 2, 7);
    const { notes, from } = writtenSegment(state, scale, clef, degree);
    const gap = degree - 1 - from;
    const right = notes[gap]!;
    const one = (p: PitchedNote): PitchOption => ({
      kind: 'card',
      visual: { type: 'staff', clef, notes: [writtenOf(p)] },
      claim: { type: 'none' },
    });
    return pitchQuestion(
      state,
      'spellGap',
      { type: 'staffRun', clef, notes: notes.map((n, i) => (i === gap ? null : writtenOf(n))) },
      placed(state, want, one(right), otherNames(state, right).map(one)),
      want,
      { scale: scaleName(scale) },
    );
  },
});

/** EM42 (N2): three or four written notes in a row, their names put in order; one name more. */
export const EM42 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM42',
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const length = evenly(state, 'EM42:length', [3, 4]);
    const run = scaleRun(scale, 'up', clef);
    const from = pick(
      state.random,
      Array.from({ length: 9 - length }, (_, i) => i),
    );
    const notes = run.slice(from, from + length);
    const rights: ScaleItem[] = notes.map((note) => ({ kind: 'name', note }));
    const letters = new Set(notes.map((n) => n.note.letter));
    const extra = pick(
      state.random,
      SIMPLE_NAMES.filter((n) => !letters.has(n.letter) && n.accidental === 0),
    );
    return scaleSequence(
      state,
      {
        ask: 'readStaff',
        direction: 'up',
        slots: notes.map(() => null),
        bank: shuffle(state.random, [...rights, { kind: 'name', note: withOctaveOf(extra, notes[0]!) }]),
        reusable: false,
        staff: { clef, notes: notes.map(writtenOf) },
      },
      rights,
    );
  },
});

/** Another spelling of the same sound with another letter (Fá♯ as Sol♭), never Mi♯, Fá♭, Si♯, Dó♭. */
function respelled(p: PitchedNote): PitchedNote | undefined {
  return simpleSpellings(midiOf(p)).find(
    (s) =>
      s.note.letter !== p.note.letter &&
      !((s.note.letter === 'E' || s.note.letter === 'B') && s.note.accidental === 1) &&
      !((s.note.letter === 'F' || s.note.letter === 'C') && s.note.accidental === -1),
  );
}

/**
 * EM43 (N3): "Qual trecho tem uma nota errada para Fá maior?": four written segments on one clef;
 * in one, a sign changed by a semitone (Si natural for Si♭): its pitch is wrong.
 * EM44 (N3): "Qual trecho soa certo mas tem um nome errado?": in one, a note of the scale with a sign
 * written with another letter (Sol♭ for Fá♯): the same sound, the wrong spelling.
 */
export const spotWritten = (id: 'EM43' | 'EM44', scaleOf: ScaleChoice): Family => ({
  id,
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefOf(input);
    const drawn = scaleOf(input);
    const scale = id === 'EM44' && drawn === 'C' ? pick(state.random, SIGNED) : drawn;
    const run = scaleRun(scale, 'up', clef);
    const starts = shuffle(state.random, [0, 1, 2, 3, 4, 5]);
    const altered = ALTERED_DEGREES[scale].map((d) => d - 1);
    // EM44: the wrong card holds a note with a sign, to respell
    const wrongStart = id === 'EM44' ? starts.find((s) => altered.some((a) => a >= s && a < s + 3))! : starts[0]!;
    const rightStarts = starts.filter((s) => s !== wrongStart).slice(0, 3);
    const wrongNotes = run.slice(wrongStart, wrongStart + 3);
    const at =
      id === 'EM44'
        ? pick(
            state.random,
            [0, 1, 2].filter((i) => altered.includes(wrongStart + i)),
          )
        : pick(state.random, [0, 1, 2]);
    const wrongNote = id === 'EM44' ? respelled(wrongNotes[at]!)! : outsideOf(scale, wrongNotes[at]!, state.random);
    const broken = wrongNotes.map((n, i) => (i === at ? wrongNote : n));
    const q = spotQuestion(
      state,
      id === 'EM43' ? 'wrongPitchWritten' : 'wrongSpelling',
      want,
      staffCard(clef, broken),
      rightStarts.map((s) => staffCard(clef, run.slice(s, s + 3))),
    );
    return { ...q, scale: scaleName(scale) };
  },
});

/** A wrong writing of a note of the scale: its sign changed, or (when it has one) another letter for its sound. */
function wrongWriting(state: DrawState, scale: ScaleId, right: PitchedNote): PitchedNote {
  const other = right.note.accidental !== 0 ? respelled(right) : undefined;
  return other && evenly(state, 'T8.7:wrong', ['spelling', 'pitch']) === 'spelling'
    ? other
    : outsideOf(scale, right, state.random);
}

/**
 * EM45 (N3): "A nota marcada está errada em Si♭ maior. Qual é a certa?": three written notes, one
 * marked; four names: the right one, the wrong one as written, two others.
 */
export const EM45 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM45',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const degree = degreeOf(state, 'EM45', scale, 2, 7);
    const { notes, from } = writtenSegment(state, scale, clef, degree);
    const at = degree - 1 - from;
    const right = notes[at]!;
    const wrong = wrongWriting(state, scale, right);
    const key = (p: PitchedNote) => `${p.note.letter}${p.note.accidental}`;
    const others = otherNames(state, right)
      .filter((p) => key(p) !== key(wrong))
      .slice(0, 2);
    const option = (p: PitchedNote): PitchOption => ({ kind: 'name', name: nameOf(p) });
    return pitchQuestion(
      state,
      'fixMarked',
      { type: 'staffRun', clef, notes: notes.map((n, i) => writtenOf(i === at ? wrong : n)), marked: at },
      placed(state, want, option(right), [wrong, ...others].map(option)),
      want,
      { scale: scaleName(scale) },
    );
  },
});

/** EM46 (N3): "Corrija o grau 7 de Dó maior": the note starts where it is written wrong, with its sign. */
export const EM46 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM46',
  game: 'place',
  draw: (input) => {
    const { state } = input;
    const clef = clefOf(input);
    const scale = scaleOf(input);
    const degree = degreeOf(state, 'EM46', scale, 2, 7);
    return writeDegree(state, clef, scale, degree, wrongWriting(state, scale, noteOf(scale, clef, degree)));
  },
});

/**
 * The clef of a question of T8.7 and whether the note it is about has a sign (EM37–EM42, EM45,
 * EM46): the level checks "ao menos um acidente e uma natural em ambas na rodada". Undefined for
 * the cards of Ache o erro, whose target is the wrong card.
 */
export function staffTarget(q: TrailQuestion): { clef: Clef; signed: boolean } | undefined {
  if (q.kind === 'pitch' && !q.spot && q.visual && (q.visual.type === 'staff' || q.visual.type === 'staffRun')) {
    const right = q.options[q.correctIndex];
    if (right?.kind === 'name') return { clef: q.visual.clef, signed: right.name.sign !== 'none' };
    if (right?.kind === 'card' && right.visual.type === 'staff') {
      return { clef: q.visual.clef, signed: right.visual.notes[0]!.sign !== 'none' };
    }
    if (q.visual.type === 'staff') return { clef: q.visual.clef, signed: q.visual.notes[0]!.sign !== 'none' };
    return undefined;
  }
  if (q.kind === 'find' && q.prompt.type === 'staff') {
    return { clef: q.prompt.clefSign ?? 'treble', signed: q.prompt.note.note.accidental !== 0 };
  }
  if (q.kind === 'place' && q.targetSign) {
    return { clef: q.clefSign ?? 'treble', signed: q.targetSign !== 'none' && q.targetSign !== 'natural' };
  }
  if (q.kind === 'scaleSequence' && q.staff) {
    return { clef: q.staff.clef, signed: q.staff.notes.some((n) => n.sign !== 'none') };
  }
  return undefined;
}
