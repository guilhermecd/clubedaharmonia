import {
  type KeyboardView,
  type PairCard,
  type PublicQuestion,
  type Substage,
  partOfObjective,
  publicQuestion,
} from '@clube/games';
import type { PitchedNote } from '@clube/theory';
import type { TrailRoundDto } from '../trail/dto/trail.dto.js';
import type { MixedRoundDto } from './dto/mixed-round.dto.js';
import type { StoredQuestion } from './stored-question.js';
import type { KeyboardViewDto, TrailQuestionDto } from './dto/trail-question.dto.js';

/*
 * How a question goes to the device: what each kind shows, never its answer. A new kind of
 * question adds its branch to `questionDto` (and its class to `dto/trail-question.dto.ts`).
 */

/** A round of one part as the API sends it: the questions, without their answers. */
export function trailRoundDto(
  sessionId: string,
  substage: Substage,
  level: number,
  questions: readonly StoredQuestion[],
): TrailRoundDto {
  return {
    sessionId,
    stage: substage.id.split('.')[0]!,
    substage: substage.id,
    game: substage.game,
    level,
    levels: substage.levels,
    questions: questions.map((q) => {
      // T1 (O21, O22): a review item says the part it takes up again ("retome a habilidade")
      const origin = substage.id.startsWith('T1.') ? q.evidence?.origin : undefined;
      const reviewOf = origin ? partOfObjective(origin) : undefined;
      return { ...questionDto(publicQuestion(q.question)), ...(reviewOf ? { reviewOf } : {}) };
    }),
  };
}

export const pitched = (p: PitchedNote) => ({ letter: p.note.letter, accidental: p.note.accidental, octave: p.octave });
const natural = (letter: string) => ({ letter, accidental: 0 });
const keyboardDto = (k: KeyboardView): KeyboardViewDto => ({
  first: pitched(k.first),
  whiteKeys: k.whiteKeys,
  labels: k.labels,
  lit: [...k.lit],
  ...(k.minimap ? { minimap: true } : {}),
  ...(k.reference !== undefined ? { reference: k.reference } : {}),
});

const pairCard = (card: PairCard) => ({
  note: pitched(card.note),
  ...(card.clefSign ? { clefSign: card.clefSign } : {}),
});

/** A trail question as the API sends it (no answer in it). */
export function questionDto(q: PublicQuestion): TrailQuestionDto {
  if (q.kind === 'staff')
    return {
      kind: q.kind,
      index: q.index,
      note: pitched(q.note),
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      ...(q.neighbour ? { neighbour: q.neighbour } : {}),
      options: q.options.map(natural),
    };
  if (q.kind === 'spot') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      cards: q.options.map((card) => ({ note: pitched(card.note), letter: card.letter })),
    };
  }
  if (q.kind === 'sameNote') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      note: pitched(q.note),
      staves: q.options.map(pitched),
    };
  }
  if (q.kind === 'place') {
    const { prompt: p } = q;
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      write:
        p.type === 'note'
          ? {
              type: p.type,
              letter: p.letter,
              ...(p.side ? { side: p.side } : {}),
              ...(p.register ? { register: p.register } : {}),
            }
          : p.type === 'key'
            ? { type: p.type, keyboard: keyboardDto(p.keyboard) }
            : p.type === 'step'
              ? { type: p.type, direction: p.direction, reference: pitched(p.reference) }
              : { type: p.type, reference: pitched(p.reference) },
      start: q.start,
      minStep: q.minStep,
      maxStep: q.maxStep,
    };
  }
  if (q.kind === 'pairs') {
    return {
      kind: q.kind,
      index: q.index,
      pairCards: q.cards.map(pairCard),
      names: [...q.names],
      ...(q.partners ? { partners: q.partners.map(pairCard) } : {}),
    };
  }
  if (q.kind === 'sequence' && q.given !== undefined) {
    // T2 v2.0 (V5): no staff; the notes would tell the answer, so only how many places there are
    return {
      kind: q.kind,
      index: q.index,
      notes: [],
      names: [...q.cards],
      given: q.given,
      ...(q.direction ? { direction: q.direction } : {}),
      places: q.notes.length,
      // T2 v2.0 (A4): the melody to hear, and the bank of the 7 names
      ...(q.heard ? { sounds: [{ events: q.heard.events.map((e) => ({ ...e })) }], mustHear: true } : {}),
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.reusableCards ? { reusable: true } : {}),
    };
  }
  if (q.kind === 'sequence') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      notes: q.notes.map(pitched),
      names: [...q.cards],
      ...(q.reusableCards ? { reusable: true } : {}),
    };
  }
  if (q.kind === 'keySequence') {
    return {
      kind: q.kind,
      index: q.index,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      notes: q.notes.map(pitched),
      keyboard: keyboardDto(q.keyboard),
      ...(q.silentTaps ? { silentTaps: true } : {}),
    };
  }
  if (q.kind === 'staffText') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.ask,
      clef: q.clef,
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      notes: q.notes.map(pitched),
      ...(q.place ? { place: q.place } : {}),
      ...(q.letter ? { letter: q.letter } : {}),
      ...(q.silent ? { silent: true } : {}),
      ...(q.register ? { register: q.register } : {}),
      ...(q.keyboard ? { keyboard: keyboardDto(q.keyboard) } : {}),
      choices: [...q.options],
    };
  }
  if (q.kind === 'keyChoice') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.ask,
      keyboard: keyboardDto(q.keyboard),
      ...(q.letter ? { letter: q.letter } : {}),
      choices: [...q.options],
    };
  }
  if (q.kind === 'find') {
    const { prompt: p } = q;
    const sign = 'clefSign' in p && p.clefSign ? { clefSign: p.clefSign } : {};
    const prompt =
      p.type === 'staff'
        ? { type: p.type, note: pitched(p.note), ...sign }
        : p.type === 'staffPair'
          ? { type: p.type, direction: p.direction, notes: p.notes.map(pitched), ...sign }
          : { ...p };
    const confirm = q.confirm ? { confirm: true } : {};
    const naturalOnly = q.naturalOnly ? { naturalOnly: true } : {};
    const groupArea = q.groupArea ? { groupArea: true } : {};
    const multiSelect = q.multiSelect ? { multiSelect: true } : {};
    return {
      kind: q.kind,
      index: q.index,
      keyboard: keyboardDto(q.keyboard),
      prompt,
      taps: q.taps,
      ...confirm,
      ...naturalOnly,
      ...groupArea,
      ...multiSelect,
    };
  }
  if (q.kind === 'listen') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.prompt,
      sounds: q.sounds.map((s) => ({ events: s.events.map((e) => ({ ...e })) })),
      answers: q.options.map((o) =>
        o.kind === 'contour'
          ? { kind: o.kind, heights: [...o.value] }
          : o.kind === 'bars'
            ? { kind: o.kind, lengths: [...o.value] }
            : o.kind === 'names'
              ? { kind: o.kind, letters: [...o.value] }
              : o.kind === 'key'
                ? { kind: o.kind, key: o.value }
                : o.kind === 'staff'
                  ? { kind: o.kind, notes: o.value.map(pitched), ...(o.clefSign ? { clefSign: o.clefSign } : {}) }
                  : { kind: o.kind, value: o.value },
      ),
      ...(q.written ? { written: q.written.map(pitched) } : {}),
      ...(q.clefSign ? { clefSign: q.clefSign } : {}),
      ...(q.shown !== undefined ? { shown: q.shown } : {}),
      ...(q.mustHear ? { mustHear: true } : {}),
      ...(q.replayAfterAnswer ? { replayAfterAnswer: true } : {}),
      ...(q.instrument ? { instrument: q.instrument } : {}),
      ...(q.startLetter ? { startLetter: q.startLetter } : {}),
      ...(q.melodyKeys ? { melodyKeys: [...q.melodyKeys] } : {}),
      ...(q.gapNames ? { gapNames: q.gapNames.map((l) => l ?? '') } : {}),
      ...(q.keyboard ? { keyboard: keyboardDto(q.keyboard) } : {}),
      // counts only with the sound on (every question answered by ear)
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
      ...(q.confirm ? { confirm: true } : {}),
      ...(q.reference ? { reference: true } : {}),
      ...(q.choose ? { choose: q.choose } : {}),
      ...(q.transfer ? { transfer: true } : {}),
    };
  }
  // T1 v2.0 (CC): two sentences, by id
  if (q.kind === 'statement') return { kind: q.kind, index: q.index, statements: [...q.options] };
  // T1 v2.0 (ATO, TO, DO): the cards or the melody, never the order
  if (q.kind === 'soundSequence') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.ask,
      sounds: q.sounds.map((s) => ({ events: s.events.map((e) => ({ ...e })) })),
      ...(q.arrows ? { arrows: [...q.arrows] } : {}),
      places: q.places,
      ...(q.mustHear ? { mustHear: true } : {}),
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
    };
  }
  const st = q.stimulus;
  return {
    kind: q.kind,
    index: q.index,
    options: q.options.map(natural),
    stimulus:
      st.type === 'key'
        ? { type: st.type, keyboard: keyboardDto(st.keyboard) }
        : st.type === 'gap'
          ? {
              type: st.type,
              sequence: st.sequence.map((l) => l ?? ''),
              ...(st.direction ? { direction: st.direction } : {}),
            }
          : { ...st },
  };
}

/** A round of questions from several parts (Treino livre, Desafio do dia, Revisão): each says its part. */
export function mixedRoundDto(sessionId: string, questions: readonly StoredQuestion[]): MixedRoundDto {
  return {
    sessionId,
    questions: questions.map((q, index) => ({
      ...questionDto(publicQuestion({ ...q.question, index })),
      substage: q.substage,
    })),
  };
}
