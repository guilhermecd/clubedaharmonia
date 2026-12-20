import type {
  FindPrompt,
  Instrument,
  KeyAnswer,
  KeyAsk,
  KeyboardView,
  ListenOption,
  ListenPrompt,
  Move,
  NameStimulus,
  PlacePrompt,
  PublicQuestion,
  Sound,
  SoundSequenceQuestion,
  StaffAnswer,
  StaffTextAsk,
} from '@clube/games';
import { type Clef, type Letter, type Stem, pitchedNote } from '@clube/theory';
import type { PairCardDto, TrailQuestionDto } from '../api/generated';
import { pitchedFrom } from '../game-text/staff-game-text';

const keyboardView = (k: NonNullable<TrailQuestionDto['keyboard']>): KeyboardView => ({
  first: pitchedFrom(k.first),
  whiteKeys: k.whiteKeys,
  labels: k.labels,
  lit: k.lit,
  ...(k.minimap ? { minimap: true } : {}),
  ...(k.reference !== undefined ? { reference: k.reference } : {}),
});

const signOf = (clefSign?: string) => (clefSign ? { clefSign: clefSign as Clef } : {});

const pairCard = (card: PairCardDto) => ({
  note: pitchedFrom(card.note),
  ...signOf(card.clefSign),
});

/** The API's question (one shape with optional fields) as the game rules' types. */
export function toQuestion(q: TrailQuestionDto): PublicQuestion {
  if (q.kind === 'listen') {
    return {
      kind: 'listen',
      index: q.index,
      prompt: q.ask as ListenPrompt,
      sounds: (q.sounds ?? []) as Sound[],
      options: (q.answers ?? []).map((o): ListenOption =>
        o.kind === 'contour'
          ? { kind: 'contour', value: o.heights ?? [] }
          : o.kind === 'bars'
            ? { kind: 'bars', value: o.lengths ?? [] }
            : o.kind === 'names'
              ? { kind: 'names', value: (o.letters ?? []) as Letter[] }
              : o.kind === 'key'
                ? { kind: 'key', value: o.key ?? 0 }
                : o.kind === 'staff'
                  ? {
                      kind: 'staff',
                      value: (o.notes ?? []).map(pitchedFrom),
                      ...(o.clefSign ? { clefSign: o.clefSign as Clef } : {}),
                    }
                  : ({ kind: o.kind, value: o.value } as ListenOption),
      ),
      ...(q.written ? { written: q.written.map(pitchedFrom) } : {}),
      ...(q.written && q.clefSign ? { clefSign: q.clefSign as Clef } : {}),
      ...(q.shown !== undefined ? { shown: q.shown } : {}),
      ...(q.mustHear ? { mustHear: true } : {}),
      ...(q.replayAfterAnswer ? { replayAfterAnswer: true } : {}),
      ...(q.instrument ? { instrument: q.instrument as Instrument } : {}),
      ...(q.startLetter ? { startLetter: q.startLetter as Letter } : {}),
      ...(q.melodyKeys ? { melodyKeys: q.melodyKeys } : {}),
      // T2 v2.0 (T2.7)
      ...(q.gapNames ? { gapNames: q.gapNames.map((l) => (l ? (l as Letter) : null)) } : {}),
      ...(q.keyboard ? { keyboard: keyboardView(q.keyboard) } : {}),
      // T1 v2.0
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
      ...(q.reference ? { reference: true } : {}),
      ...(q.transfer ? { transfer: true } : {}),
      ...(q.choose ? { choose: q.choose } : {}),
      ...(q.reviewOf ? { reviewOf: q.reviewOf } : {}),
      ...(q.confirm ? { confirm: true } : {}),
    };
  }
  // T1 v2.0 (CC): two sentences by id
  if (q.kind === 'statement') return { kind: 'statement', index: q.index, options: q.statements ?? [] };
  // T1 v2.0 (ATO, TO, DO): sound cards or a melody and arrows
  if (q.kind === 'soundSequence') {
    return {
      kind: 'soundSequence',
      index: q.index,
      ask: q.ask as SoundSequenceQuestion['ask'],
      sounds: (q.sounds ?? []) as Sound[],
      places: q.places ?? 0,
      ...(q.arrows ? { arrows: q.arrows as Move[] } : {}),
      ...(q.mustHear ? { mustHear: true } : {}),
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
    };
  }
  const sign = signOf(q.clefSign);
  if (q.kind === 'spot') {
    const options = (q.cards ?? []).map((card) => ({ note: pitchedFrom(card.note), letter: card.letter as Letter }));
    return { kind: 'spot', index: q.index, ...sign, options };
  }
  if (q.kind === 'stemSpot') {
    const options = (q.stemCards ?? []).map((card) => ({ note: pitchedFrom(card.note), stem: card.stem as Stem }));
    return { kind: 'stemSpot', index: q.index, options };
  }
  if (q.kind === 'sameNote') {
    return {
      kind: 'sameNote',
      index: q.index,
      ...signOf(q.clefSign),
      note: pitchedFrom(q.note!),
      options: (q.staves ?? []).map(pitchedFrom),
    };
  }
  if (q.kind === 'pairs') {
    return {
      kind: 'pairs',
      index: q.index,
      cards: (q.pairCards ?? []).map(pairCard),
      names: (q.names ?? []) as Letter[],
      ...(q.partners ? { partners: q.partners.map(pairCard) } : {}),
    };
  }
  if (q.kind === 'sequence') {
    const reusable = q.reusable ? { reusableCards: true } : {};
    const cards = (q.names ?? []) as Letter[];
    if (q.given) {
      // T2 v2.0 (V5): no notes come before the answer (they would tell it); one place for each,
      // all on the given name, and the sounds are made from the right names once graded
      const given = q.given as Letter;
      const notes = Array.from({ length: q.places ?? cards.length }, () => pitchedNote(given, 4));
      // T2 v2.0 (A4): the melody to hear and the bank of names; no way to say
      const heard = q.sounds?.[0];
      if (heard) {
        return {
          kind: 'sequence',
          index: q.index,
          notes,
          cards,
          given,
          partialFromOne: true,
          heard: heard as Sound,
          ...reusable,
        };
      }
      const direction = q.direction === 'down' ? ('down' as const) : ('up' as const);
      return { kind: 'sequence', index: q.index, notes, cards, given, direction, partialFromOne: true };
    }
    const notes = (q.notes ?? []).map(pitchedFrom);
    return { kind: 'sequence', index: q.index, ...sign, notes, cards, ...reusable };
  }
  if (q.kind === 'keySequence') {
    const notes = (q.notes ?? []).map(pitchedFrom);
    const silentTaps = q.silentTaps ? { silentTaps: true } : {};
    return { kind: 'keySequence', index: q.index, ...sign, notes, keyboard: keyboardView(q.keyboard!), ...silentTaps };
  }
  if (q.kind === 'place') {
    const { keyboard, reference, ...asked } = q.write!;
    const prompt = {
      ...asked,
      ...(keyboard ? { keyboard: keyboardView(keyboard) } : {}),
      ...(reference ? { reference: pitchedFrom(reference) } : {}),
    } as PlacePrompt;
    const { start = 0, minStep = 0, maxStep = 8 } = q;
    return { kind: 'place', index: q.index, ...sign, prompt, start, minStep, maxStep };
  }
  if (q.kind === 'staffText') {
    return {
      kind: 'staffText',
      index: q.index,
      ask: q.ask as StaffTextAsk,
      clef: q.clef ?? true,
      ...sign,
      notes: (q.notes ?? []).map(pitchedFrom),
      ...(q.place ? { place: q.place as StaffAnswer } : {}),
      ...(q.letter ? { letter: q.letter as Letter } : {}),
      ...(q.stems ? { stems: q.stems as Stem[] } : {}),
      ...(q.direction ? { direction: q.direction as Stem['direction'] } : {}),
      ...(q.silent ? { silent: true } : {}),
      ...(q.register ? { register: q.register as 'lower' | 'higher' } : {}),
      ...(q.keyboard ? { keyboard: keyboardView(q.keyboard) } : {}),
      options: (q.choices ?? []) as StaffAnswer[],
    };
  }
  if (q.kind === 'keyChoice') {
    return {
      kind: 'keyChoice',
      index: q.index,
      ask: q.ask as KeyAsk,
      keyboard: keyboardView(q.keyboard!),
      ...(q.letter ? { letter: q.letter as Letter } : {}),
      options: (q.choices ?? []) as KeyAnswer[],
    };
  }
  const options = (q.options ?? []).map((o) => o.letter as Letter);
  if (q.kind === 'staff') {
    const neighbour = q.neighbour as 'above' | 'below' | undefined;
    return {
      kind: 'staff',
      index: q.index,
      note: pitchedFrom(q.note!),
      ...sign,
      ...(neighbour ? { neighbour } : {}),
      options,
    };
  }
  if (q.kind === 'find') {
    return {
      kind: 'find',
      index: q.index,
      keyboard: keyboardView(q.keyboard!),
      prompt: q.prompt?.note
        ? { type: 'staff', note: pitchedFrom(q.prompt.note), ...signOf(q.prompt.clefSign) }
        : q.prompt?.notes
          ? {
              type: 'staffPair',
              notes: q.prompt.notes.map(pitchedFrom),
              direction: q.prompt.direction as 'up' | 'down',
              ...signOf(q.prompt.clefSign),
            }
          : (q.prompt as unknown as FindPrompt),
      taps: q.taps ?? 1,
      ...(q.confirm ? { confirm: true } : {}),
      ...(q.naturalOnly ? { naturalOnly: true } : {}),
      ...(q.groupArea ? { groupArea: true } : {}),
      ...(q.multiSelect ? { multiSelect: true } : {}),
    };
  }
  const st = q.stimulus!;
  const stimulus: NameStimulus =
    st.type === 'key'
      ? { type: 'key', keyboard: keyboardView(st.keyboard!) }
      : st.type === 'gap'
        ? {
            type: 'gap',
            sequence: (st.sequence ?? []).map((l) => (l ? (l as Letter) : null)),
            ...wayOf(st.direction),
          }
        : st.type === 'between'
          ? { type: 'between', low: st.low as Letter, high: st.high as Letter, ...wayOf(st.direction) }
          : {
              type: st.type as 'after' | 'before',
              letter: st.letter as Letter,
              ...(st.inOrder ? { inOrder: true as const } : {}),
            };
  return { kind: 'name', index: q.index, stimulus, options };
}

/** T2 v2.0: the way said in a question about the order of the names. */
function wayOf(direction: string | undefined): { direction?: 'up' | 'down' } {
  return direction === 'up' || direction === 'down' ? { direction } : {};
}
