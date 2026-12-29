/**
 * T10 · Intervalos: the words of its questions, options, drawings and feedback (sheet
 * `docs/trilha/T10-intervalos/FICHA.md`). Classes are said in full ("3ª menor", "Uníssono justo"),
 * distances in semitones; a sound is never given a class, and octaves are never numbers.
 */
import {
  type FindPrompt,
  type IntervalClaim,
  type IntervalOption,
  type IntervalVisual,
  type ListenOption,
  type PlacePrompt,
  type PublicIntervalQuestion,
  type PublicKeyPairsQuestion,
  type PublicListenQuestion,
  type PublicScaleSequenceQuestion,
  type Sound,
  isolatedPlace,
} from '@clube/games';
import {
  type IntervalClass,
  type IntervalDirection,
  type PitchedNote,
  classSemitones,
  diatonicDistance,
  diatonicShift,
  effectivePitches,
  intervalNumber,
  intervalOf,
  invertClass,
  keyOfSymbols,
  midiOf,
  parsePitchedNote,
  writtenDirection,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { formRule } from './minor-scale-text';
import { noteName, pitchName, spelledName } from './note-name';
import { scaleName } from './scale-name';

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;
type Result = 'correct' | 'partial' | 'wrong';
type Two = readonly PitchedNote[];

// ---- classes, distances and pairs

/** "3ª menor", "Uníssono justo". */
export function className(t: TFunction, { number, quality }: IntervalClass): string {
  const f = tr(t);
  return number === 1
    ? f(`interval.unison.${quality}`)
    : f('interval.className', { number, quality: f(`interval.quality.${quality}`) });
}
/** "uma 3ª menor", "um uníssono justo". */
export function aClass(t: TFunction, c: IntervalClass): string {
  const name = className(t, c);
  return c.number === 1
    ? tr(t)('interval.article.unison', { name: name.toLowerCase() })
    : tr(t)('interval.article.other', { name });
}
/** "5 semitons". */
export const semitonesText = (t: TFunction, count: number): string => tr(t)('interval.semitones', { count });
/** "5 semitons abaixo". */
export const wayText = (t: TFunction, count: number, direction: IntervalDirection): string =>
  tr(t)('interval.way', { semitones: semitonesText(t, count), way: tr(t)(`interval.ways.${direction}`) });

/** 7 is "3 tons e 1 semitom". */
export function tonesText(t: TFunction, value: number): string {
  const f = tr(t);
  const tones = Math.floor(value / 2);
  return [
    ...(tones > 0 ? [f('interval.tones', { count: tones })] : []),
    ...(value % 2 > 0 || tones === 0 ? [semitonesText(t, value % 2)] : []),
  ].join(f('interval.and'));
}

const both = (pair: Two): [PitchedNote, PitchedNote] => {
  const [a, b] = pair;
  if (!a || !b) throw new Error('an interval has two notes');
  return [a, b];
};
const distance = (pair: Two): number => Math.abs(midiOf(both(pair)[1]) - midiOf(both(pair)[0]));

/** "Dó ↑ Mi♭": the two names and the way from the first to the second. */
export function pairArrow(pair: Two): string {
  const [a, b] = both(pair);
  const way = writtenDirection(a, b);
  return `${pitchName(a)} ${way === 'up' ? '↑' : way === 'down' ? '↓' : '–'} ${pitchName(b)}`;
}
/** The same, said to screen readers. */
export function pairSpoken(t: TFunction, pair: Two): string {
  const [a, b] = both(pair);
  return tr(t)(`interval.labels.${writtenDirection(a, b) ?? 'still'}`, { first: pitchName(a), second: pitchName(b) });
}

/** "3 nomes (Mi, Fá, Sol)": the names counted, without signs, the first and the last included. */
function countedNames(t: TFunction, pair: Two): string {
  const [a, b] = both(pair);
  const count = intervalNumber(a, b);
  const step = diatonicDistance(a, b) < 0 ? -1 : 1;
  const names = Array.from({ length: count }, (_, i) => {
    const { letter } = diatonicShift(a, i * step).note;
    return noteName({ letter, accidental: 0 });
  }).join(', ');
  return tr(t)('interval.feedback.names', { count, names });
}

/** "3ª menor: 3 nomes (Mi, Fá, Sol) e 3 semitons." */
function why(t: TFunction, pair: Two): string {
  const c = intervalOf(...both(pair));
  const names = countedNames(t, pair);
  const semitones = semitonesText(t, distance(pair));
  return c
    ? tr(t)('interval.feedback.why', { interval: className(t, c), names, semitones })
    : tr(t)('interval.feedback.size', {
        first: pitchName(both(pair)[0]),
        second: pitchName(both(pair)[1]),
        names,
        semitones,
      });
}

/** The two notes outlined in a bar, as they sound under its key signature and signs. */
function outlined({ score }: Extract<IntervalVisual, { type: 'measure' }>): [PitchedNote, PitchedNote] {
  // the bars of T10 have no rests nor ties: one note for each event
  const ends = [...score.bars, score.notes.length];
  const bars = ends.map((end, i) => score.notes.slice(i === 0 ? 0 : ends[i - 1]!, end));
  const sounds = effectivePitches(
    bars.map((bar) =>
      bar.map((n) => ({ letter: n.pitch!.note.letter, octave: n.pitch!.octave, sign: n.sign ?? 'none' })),
    ),
    score.key ? keyOfSymbols(score.key, score.clef ?? 'treble') : [],
  );
  return both(sounds.slice(score.pair, (score.pair ?? 0) + 2));
}

/** The two notes a drawing is about, when it has them. */
export function notesOf(v: IntervalVisual | undefined): [PitchedNote, PitchedNote] | undefined {
  switch (v?.type) {
    case 'names':
    case 'staff':
    case 'change':
    case 'respell':
      return both(v.pair);
    case 'scale':
      return both([v.notes[v.from]!, v.notes[v.to]!]);
    case 'measure':
      return outlined(v);
    default:
      return undefined;
  }
}

// ---- the `noteInterval` questions (Relâmpago and Ache o erro)

const COUNT_ASKS = new Set<string>(['number', 'whichNumber', 'wrongNumber', 'compareNumber']);
const STEP_ASKS = new Set<string>(['semitones', 'compareDistance', 'compareSound']);
const CLASS_ASKS = new Set<string>([
  ...[
    'class',
    'whichClass',
    'wrongClass',
    'numberAndDistance',
    'perfectOrNot',
    'fromTonic',
    'inScale',
    'classAndDistance',
  ],
]);

/** Title and help line. */
export function intervalQuestionText(t: TFunction, q: PublicIntervalQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const v = q.visual;
  const title = f(`interval.asks.${q.ask}`, {
    number: q.number ?? (v?.type === 'number' ? v.value : ''),
    interval: q.interval ? aClass(t, q.interval) : v?.type === 'class' ? className(t, v.interval) : '',
    degree: q.degree ?? '',
    semitones: v?.type === 'semitones' ? semitonesText(t, v.value) : '',
  });
  const hint = COUNT_ASKS.has(q.ask)
    ? 'count'
    : STEP_ASKS.has(q.ask)
      ? 'steps'
      : CLASS_ASKS.has(q.ask)
        ? 'both'
        : q.ask === 'inContext' || q.ask === 'wrongAnalysis'
          ? 'context'
          : undefined;
  return hint ? { title, hint: f(`interval.hints.${hint}`) } : { title };
}

/** A card of Ache o erro, or a pair on a small staff: drawn inside its button, with its number. */
export const isDrawnInterval = (o: IntervalOption): boolean =>
  o.kind === 'card' || (o.kind === 'pair' && o.clef !== undefined);

/** The words of an option; a card says what it shows and what it claims. */
export function intervalOptionText(t: TFunction, option: IntervalOption, index: number): string {
  const f = tr(t);
  switch (option.kind) {
    case 'word':
      return f(`interval.words.${option.value}`);
    case 'number':
      return f('interval.number', { number: option.value });
    case 'semitones':
      return semitonesText(t, option.value);
    case 'tones':
      return tonesText(t, option.value);
    case 'size':
      return f('interval.size', { number: option.number, semitones: semitonesText(t, option.semitones) });
    case 'class': {
      const name = className(t, option.interval);
      return option.semitones === undefined
        ? name
        : f('interval.classSize', { interval: name, semitones: semitonesText(t, option.semitones) });
    }
    case 'notPerfect':
      return f(option.number === 1 ? 'interval.notPerfect.one' : 'interval.notPerfect.other', {
        number: option.number,
      });
    case 'way':
      return wayText(t, option.semitones, option.direction);
    case 'name':
      return spelledName(option.name);
    case 'pair':
      return option.clef
        ? `${f('interval.labels.card', { number: index + 1 })}: ${intervalVisualLabel(t, { type: 'staff', clef: option.clef, pair: option.pair as [PitchedNote, PitchedNote] })}`
        : pairArrow(option.pair);
    case 'card': {
      const shown = option.visual ? `${intervalVisualLabel(t, option.visual)}, ` : '';
      return `${f('interval.labels.card', { number: index + 1 })}: ${shown}${intervalClaimText(t, option.claim)}`;
    }
  }
}

/** What a card says: "3ª menor", "Pedido: 3ª menor", "5ª justa vira 4ª justa". */
export function intervalClaimText(t: TFunction, claim: IntervalClaim): string {
  const f = tr(t);
  switch (claim.type) {
    case 'number':
      return f('interval.claims.number', { number: claim.value });
    case 'class':
      return className(t, claim.interval);
    case 'asked':
      return f('interval.claims.asked', { interval: className(t, claim.interval) });
    case 'inversion':
      return f('interval.claims.inversion', { from: className(t, claim.from), to: className(t, claim.to) });
    case 'heard':
      return f(claim.proves ? 'interval.claims.proves' : 'interval.claims.maybe', {
        semitones: semitonesText(t, claim.semitones),
        interval: className(t, claim.interval),
      });
  }
}

/** What a drawing shows, for screen readers (never the answer). */
export function intervalVisualLabel(t: TFunction, v: IntervalVisual): string {
  const f = tr(t);
  switch (v.type) {
    case 'names':
      return pairSpoken(t, v.pair);
    case 'staff': {
      const [first, second] = both(v.pair).map(pitchName);
      return f(`interval.labels.${v.together ? 'together' : 'staff'}`, {
        clef: f(`pitch.labels.${v.clef === 'bass' ? 'fa' : 'sol'}`),
        first,
        second,
      });
    }
    case 'pairs':
      return f('interval.labels.or', { first: pairSpoken(t, v.pairs[0]!), second: pairSpoken(t, v.pairs[1]!) });
    case 'keys':
      return f(v.from === v.to ? 'interval.labels.sameKey' : 'interval.labels.keys');
    case 'scale':
      return f('interval.labels.scale', {
        scale: scaleName(t, v.tonic, v.mode),
        names: v.notes.map(pitchName).join(', '),
        first: pitchName(v.notes[v.from]!),
        second: pitchName(v.notes[v.to]!),
      });
    case 'measure':
      return f('pitch.labels.measure', {
        time: v.score.time ? `${v.score.time.beats}/${v.score.time.unit}` : '',
        clef: f(`pitch.labels.${v.score.clef === 'bass' ? 'fa' : 'sol'}`),
      });
    case 'class':
      return className(t, v.interval);
    case 'number':
      return f('interval.number', { number: v.value });
    case 'semitones':
      return semitonesText(t, v.value);
    case 'order':
      return f('interval.labels.order', {
        from: pitchName(v.from),
        interval: className(t, v.interval),
        way: f(`interval.ways.${v.direction}`),
      });
    case 'change':
      return f(`interval.labels.change_${v.semitones}`, { pair: pairSpoken(t, v.pair) });
    case 'respell':
      return f('interval.labels.respell', { pair: pairSpoken(t, v.pair), interval: className(t, v.interval) });
  }
}

/** The class a pair makes, or nothing for a pair without one. */
const nameOfPair = (t: TFunction, pair: Two): string => {
  const c = intervalOf(...both(pair));
  return c ? className(t, c) : '';
};

/** "9 = 3 + 6" and what the quality becomes. */
function inversionLine(t: TFunction, from: IntervalClass): string {
  const f = tr(t);
  const to = invertClass(from);
  return f('interval.feedback.invertedClass', {
    from: className(t, from),
    to: className(t, to),
    first: from.number,
    second: to.number,
    rule: f(`interval.feedback.rules.${from.quality}`),
  });
}

/** The line of the feedback: what is right, and why. */
export function intervalFeedbackLine(t: TFunction, q: PublicIntervalQuestion, rightIndex: number): string {
  const f = tr(t);
  const fb = (key: string, values?: Record<string, unknown>) => f(`interval.feedback.${key}`, values);
  const right = q.options[rightIndex]!;
  const v = q.visual;
  const pair = notesOf(v);
  const cardShown = right.kind === 'card' ? right.visual : undefined;
  const cardPair = notesOf(cardShown);
  const onCard = (line: string) => `${fb('card', { number: rightIndex + 1 })} ${line}`;
  switch (q.ask) {
    case 'presentation':
      return fb(right.kind === 'word' && right.value === 'harmonic' ? 'harmonic' : 'melodic');
    case 'movement':
    case 'timeDirection': {
      const word = right.kind === 'word' ? right.value : 'stays';
      return fb(word === 'ascending' ? 'rises' : word === 'descending' ? 'falls' : word);
    }
    case 'number':
      return fb('number', { number: intervalNumber(...both(pair!)), names: countedNames(t, pair!) });
    case 'whichNumber': {
      const two = right.kind === 'pair' ? right.pair : [];
      return fb('number', { number: q.number, names: countedNames(t, two) });
    }
    case 'wrongNumber':
      return onCard(fb('number', { number: intervalNumber(...both(cardPair!)), names: countedNames(t, cardPair!) }));
    case 'semitones':
      return v?.type === 'keys' && v.from !== v.to
        ? fb('semitones', { semitones: semitonesText(t, Math.abs(v.to - v.from)) })
        : fb('sameKey');
    case 'inTones': {
      const value = v?.type === 'semitones' ? v.value : 0;
      return fb('inTones', { semitones: semitonesText(t, value), tones: tonesText(t, value) });
    }
    case 'compareNumber': {
      const [a, b] = v?.type === 'pairs' ? v.pairs : [];
      return fb('compareNumber', { first: intervalNumber(...both(a!)), second: intervalNumber(...both(b!)) });
    }
    case 'compareDistance':
    case 'compareSound': {
      const [a, b] = v?.type === 'pairs' ? v.pairs : [];
      return fb('compareDistance', {
        first: semitonesText(t, distance(a!)),
        second: semitonesText(t, distance(b!)),
      });
    }
    case 'numberAndDistance': {
      const [a, b] = pair!;
      return fb('size', {
        first: pitchName(a),
        second: pitchName(b),
        names: countedNames(t, pair!),
        semitones: semitonesText(t, distance(pair!)),
      });
    }
    case 'class':
    case 'inScale':
      return why(t, pair!);
    // T11: in a minor scale, what the degree has to do with its form
    case 'fromTonic':
      return v?.type === 'scale' && v.mode && v.mode !== 'major'
        ? `${why(t, pair!)} ${f('minor.feedback.changed')}`
        : why(t, pair!);
    case 'classAndDistance': {
      const augmented = right.kind === 'class' && right.interval.quality === 'augmented';
      const reason = augmented
        ? f('minor.feedback.augmentedSecond')
        : formRule(t, v?.type === 'scale' ? v.mode : undefined, 'up');
      return `${why(t, pair!)} ${reason}`;
    }
    case 'whichClass':
      return why(t, right.kind === 'pair' ? right.pair : []);
    case 'perfectOrNot': {
      if (right.kind === 'class') return why(t, pair!);
      const number = intervalNumber(...both(pair!));
      return fb(number === 1 ? 'notPerfectUnison' : 'notPerfect', {
        number,
        semitones: semitonesText(t, distance(pair!)),
        perfect: semitonesText(t, classSemitones({ number, quality: 'perfect' })),
      });
    }
    case 'wrongClass':
      return onCard(why(t, cardPair!));
    case 'wrongFamily':
      return onCard(fb('family'));
    case 'changedClass': {
      if (v?.type !== 'change' || right.kind !== 'class') return '';
      return fb(`changed_${v.semitones}`, { from: nameOfPair(t, v.pair), to: className(t, right.interval) });
    }
    case 'wrongInference':
      return right.kind === 'card' && right.claim.type === 'heard'
        ? onCard(fb('inference', { semitones: semitonesText(t, right.claim.semitones) }))
        : '';
    case 'distanceToPlay':
      return v?.type === 'order'
        ? fb('toPlay', {
            interval: className(t, v.interval),
            semitones: semitonesText(t, classSemitones(v.interval)),
            side: fb(`sides.${v.direction}`),
          })
        : '';
    case 'wrongSpelling':
    case 'wrongCorrection':
      return right.kind === 'card' && right.claim.type === 'asked'
        ? onCard(fb('spelling', { actual: nameOfPair(t, cardPair!), asked: className(t, right.claim.interval) }))
        : '';
    case 'respell':
      return right.kind === 'name'
        ? fb('respell', {
            letter: noteName({ letter: right.name.letter, accidental: 0 }),
            note: spelledName(right.name),
          })
        : '';
    case 'whichInversion':
      return right.kind === 'pair'
        ? fb('inversion', { from: nameOfPair(t, pair!), to: nameOfPair(t, right.pair) })
        : '';
    case 'invertedNumber': {
      const first = v?.type === 'number' ? v.value : 0;
      return fb('sumNine', { first, second: 9 - first });
    }
    case 'invertedClass':
      return v?.type === 'class' ? inversionLine(t, v.interval) : '';
    case 'wrongInversion':
      return right.kind === 'card' && right.claim.type === 'inversion'
        ? onCard(inversionLine(t, right.claim.from))
        : '';
    case 'inContext':
      return `${fb('sounding', { first: pitchName(pair![0]), second: pitchName(pair![1]) })} ${why(t, pair!)}`;
    case 'wrongAnalysis':
      return onCard(
        `${fb('sounding', { first: pitchName(cardPair![0]), second: pitchName(cardPair![1]) })} ${why(t, cardPair!)}`,
      );
  }
}

/** The title of the feedback of any question of T10. */
export const intervalFeedbackTitle = (t: TFunction, result: Result): string => tr(t)(`interval.feedback.${result}`);

// ---- Ache no instrumento

export type IntervalFindPrompt = Extract<FindPrompt, { type: 'semitones' | 'interval' | 'heard' }>;
export const isIntervalFind = (p: FindPrompt): p is IntervalFindPrompt =>
  p.type === 'semitones' || p.type === 'interval' || p.type === 'heard';

export function intervalFindText(t: TFunction, p: IntervalFindPrompt): { title: string; hint: string } {
  const f = tr(t);
  const from = pitchName(p.from);
  const hint = f('interval.hints.lit');
  switch (p.type) {
    case 'semitones':
      return { title: f('interval.find.semitones', { from, way: wayText(t, p.value, p.direction) }), hint };
    case 'interval':
      return {
        title: f(p.direction ? 'interval.find.interval' : 'interval.find.unison', {
          from,
          interval: aClass(t, p.interval),
          way: p.direction ? f(`interval.ways.${p.direction}`) : '',
        }),
        hint,
      };
    case 'heard':
      return { title: f('interval.find.heard', { from }), hint };
  }
}

export function intervalFindFeedback(
  t: TFunction,
  p: IntervalFindPrompt,
  result: Result,
  rightKey: number,
): { title: string; line: string } {
  const f = tr(t);
  const start = midiOf(p.from);
  const way = wayText(t, Math.abs(rightKey - start), rightKey < start ? 'down' : 'up');
  const line = () => {
    if (p.type === 'heard') return f('interval.feedback.secondAt', { way });
    if (p.type === 'semitones') return f('interval.feedback.keyAt', { way });
    if (!p.direction) return f('interval.feedback.sameKeyAsk');
    return f('interval.feedback.toPlay', {
      interval: className(t, p.interval),
      semitones: semitonesText(t, classSemitones(p.interval)),
      side: f(`interval.feedback.sides.${p.direction}`),
    });
  };
  return { title: intervalFeedbackTitle(t, result), line: line() };
}

// ---- Ponha na pauta

export type IntervalPlacePrompt = Extract<PlacePrompt, { type: 'interval' | 'number' | 'change' | 'invert' }>;
export const isIntervalPlace = (p: PlacePrompt): p is IntervalPlacePrompt => isolatedPlace(p);

export function intervalPlaceTitle(t: TFunction, p: IntervalPlacePrompt): string {
  const f = tr(t);
  switch (p.type) {
    case 'interval':
      return f(`interval.write.${p.scale ? 'inScale' : p.direction ? 'interval' : 'unison'}`, {
        from: pitchName(p.from),
        interval: aClass(t, p.interval),
        way: p.direction ? f(`interval.ways.${p.direction}`) : '',
        scale: p.scale ? f('scale.name', { tonic: spelledName(p.scale) }) : '',
      });
    case 'number':
      return f('interval.write.number', {
        from: pitchName(p.from),
        number: p.number,
        way: f(`interval.ways.${p.direction}`),
      });
    case 'change':
      return f('interval.write.change', {
        from: pitchName(p.from),
        to: pitchName(p.to),
        interval: aClass(t, p.interval),
      });
    case 'invert':
      return f('interval.write.invert', {
        kept: pitchName(p.kept),
        moved: pitchName(p.moved),
        way: f(`interval.ways.${p.direction}`),
      });
  }
}

/** The note that does not move. */
export const fixedNote = (p: IntervalPlacePrompt): PitchedNote => (p.type === 'invert' ? p.kept : p.from);

export function intervalPlaceFeedback(
  t: TFunction,
  p: IntervalPlacePrompt,
  written: PitchedNote,
  right: PitchedNote,
  result: Result,
): { title: string; line: string } {
  const f = tr(t);
  const fb = (key: string, values?: Record<string, unknown>) => f(`interval.feedback.${key}`, values);
  const note = pitchName(right);
  const pair = [fixedNote(p), right];
  const reason =
    p.type === 'invert'
      ? fb('inversion', { from: nameOfPair(t, [p.kept, p.moved]), to: nameOfPair(t, pair) })
      : p.type === 'number'
        ? fb('number', { number: p.number, names: countedNames(t, pair) })
        : why(t, pair);
  const first = () => {
    if (result === 'correct') return fb('written', { note });
    if (result === 'wrong') return fb('writeWas', { note });
    if (diatonicDistance(written, right) === 0) return fb('writeSign', { note });
    return midiOf(written) === midiOf(right) ? fb('writeSameSound', { note }) : fb('writeOctave');
  };
  return { title: intervalFeedbackTitle(t, result), line: `${first()} ${reason}` };
}

// ---- Pares and Monte a sequência

export const isIntervalPairs = (q: Pick<PublicKeyPairsQuestion, 'ask'>): boolean =>
  q.ask === 'classDistance' || q.ask === 'inversions';

/** What the links are, said after the answer: "4ª justa = 5 semitons; ...". */
export function intervalPairsFeedback(
  t: TFunction,
  q: PublicKeyPairsQuestion,
  matches: readonly number[],
  words: (card: PublicKeyPairsQuestion['left'][number]) => string,
  result: Result,
): { title: string; line: string } {
  const f = tr(t);
  const link = q.ask === 'inversions' ? 'interval.pairs.becomes' : 'interval.pairs.equals';
  const list = q.left.map((card, i) => f(link, { left: words(card), right: words(q.right[matches[i]!]!) })).join('; ');
  return { title: intervalFeedbackTitle(t, result), line: f('interval.pairs.distances', { list }) };
}

export const isIntervalSequence = (q: Pick<PublicScaleSequenceQuestion, 'ask'>): boolean => q.ask === 'countNames';

export function intervalSequenceText(t: TFunction, q: PublicScaleSequenceQuestion): { title: string; hint: string } {
  const f = tr(t);
  const [first, last] = both(q.pair!).map(pitchName);
  return {
    title: f(`scale.sequence.countNames_${q.direction}`, { first, last }),
    hint: f('scale.sequence.hint'),
  };
}

export function intervalSequenceFeedback(
  t: TFunction,
  q: PublicScaleSequenceQuestion,
  result: Result,
): { title: string; line: string } {
  return {
    title: intervalFeedbackTitle(t, result),
    line: tr(t)('interval.feedback.number', {
      number: intervalNumber(...both(q.pair!)),
      names: countedNames(t, q.pair!),
    }),
  };
}

// ---- Ouça e responda (`t10…` prompts)

export function intervalListenText(
  t: TFunction,
  q: Pick<PublicListenQuestion, 'prompt' | 'semitones' | 'between'>,
): { title: string; hint: string } {
  const f = tr(t);
  const first = q.between ?? 1;
  return {
    title: f(`listen.questions.${q.prompt}`, {
      semitones: semitonesText(t, q.semitones ?? 0),
      first,
      second: first + 1,
    }),
    hint: f(q.prompt === 't10BetweenAttacks' ? 'interval.hints.between' : 'interval.hints.listen'),
  };
}

/** The words of an option of T10 by ear. */
export const intervalListenOption = (
  t: TFunction,
  option: Extract<ListenOption, { kind: 'semitones' | 'timeline' }>,
): string =>
  option.kind === 'semitones' ? semitonesText(t, option.value) : tr(t)(`interval.labels.timeline.${option.value}`);

/** Semitones between two events of a sound, from one to the next. */
const heardDistance = (sound: Sound, at = 0): number => {
  const midi = (i: number) => midiOf(parsePitchedNote(sound.events[i]!.pitch!));
  return Math.abs(midi(at + 1) - midi(at));
};

/** The line of the feedback by ear: distances in semitones, never a class. */
export function intervalListenLine(t: TFunction, q: PublicListenQuestion, rightIndex: number): string {
  const f = tr(t);
  const fb = (key: string, values?: Record<string, unknown>) => f(`interval.feedback.${key}`, values);
  const right = q.options[rightIndex]!;
  const sounds = q.reference ? q.sounds.slice(1) : q.sounds;
  const sizes = sounds.map((s) => heardDistance(s));
  const size = semitonesText(t, sizes[rightIndex] ?? 0);
  const number = rightIndex + 1;
  switch (q.prompt) {
    case 't10Presentation':
    case 't10WhichTimeline':
      return fb(right.value === 'harmonic' || right.value === 'together' ? 'heardTogether' : 'heardSequence');
    case 't10Movement':
      return fb(right.value === 'up' ? 'heardUp' : right.value === 'down' ? 'heardDown' : 'heardSame');
    case 't10Wider':
    case 't10Narrower':
      return fb('heardWider', { number, semitones: size, other: semitonesText(t, sizes[1 - rightIndex] ?? 0) });
    case 't10Widest':
      return fb('heardWidest', { number, semitones: size });
    case 't10SameDistance':
      return fb('heardSameAs', { number, semitones: size });
    case 't10WhichDistance':
      return fb('heardWasSound', { number, semitones: size });
    case 't10BetweenAttacks': {
      const first = q.between ?? 1;
      const semitones = semitonesText(t, heardDistance(q.sounds[0]!, first - 1));
      return fb('heardBetween', { first, second: first + 1, semitones });
    }
    default:
      return sizes[0] === 6 ? fb('heardTritone') : fb('heardDistance', { semitones: semitonesText(t, sizes[0] ?? 0) });
  }
}
